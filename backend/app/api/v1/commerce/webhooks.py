import logging
import uuid

import stripe
from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.commerce.products import _resolve_contents_bulk
from app.core.config import settings
from app.db.models import Order, OrderStatus, Product, User, WebhookEvent
from app.db.session import get_session
from app.integrations.stripe_client import construct_webhook_event
from app.services.email_service import (
    send_access_granted_email,
    send_receipt_email,
    send_refund_confirmation_email,
    send_sale_notification_email,
    send_welcome_email,
)
from app.services.order_service import create_order_from_checkout
from app.services.refund_service import apply_refund

logger = logging.getLogger(__name__)

router = APIRouter()


async def _record_failure(session: AsyncSession, stripe_event_id: str, error: Exception) -> None:
    """Undo any half-finished work, then save why it failed on the event row.

    `processed` is left alone. It is still False if the order or refund failed, so Stripe's
    retry runs it again, and already True if only an email failed, so the retry is skipped.
    """
    await session.rollback()
    await session.execute(
        update(WebhookEvent)
        .where(WebhookEvent.stripe_event_id == stripe_event_id)
        .values(error_message=str(error)[:1000])
    )
    await session.commit()


@router.post("/webhooks/stripe")
async def stripe_webhook(
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Handle Stripe webhook events (no auth required, verified via signature)."""
    payload = await request.body()
    sig_header = request.headers.get('stripe-signature')

    if not sig_header:
        raise HTTPException(status_code=400, detail="Missing stripe-signature HEADER")

    try:
        event = construct_webhook_event(payload, sig_header)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=f"Invalid payload: {e}")
    except stripe.SignatureVerificationError as e:
        raise HTTPException(status_code=400, detail=f"Invalid signature: {e}")

    # Idempotency, in two steps. First record that the event arrived, committed on its own
    # so the row survives whatever happens below. A conflict only means "seen before",
    # not "done": the earlier delivery may have failed.
    session.add(WebhookEvent(stripe_event_id=event['id'], event_type=event['type']))
    try:
        await session.commit()
    except IntegrityError:
        await session.rollback()

    # Then lock the row and skip only if the work was finished. Skipping on the id alone
    # would drop Stripe's retry of a failed order: the buyer has paid and gets no access.
    # The lock makes two deliveries at the same moment take turns, and populate_existing
    # rereads the row after the wait instead of trusting the copy this session just added.
    webhook_event = (
        await session.execute(
            select(WebhookEvent)
            .where(WebhookEvent.stripe_event_id == event['id'])
            .with_for_update()
            .execution_options(populate_existing=True)
        )
    ).scalar_one()
    if webhook_event.processed:
        return {"received": True, "duplicate": True}
    webhook_event.error_message = None

    # Handle the event
    if event['type'] == 'checkout.session.completed':
        session_data = event['data']['object']
        user_id = session_data.get('metadata', {}).get('user_id')
        # Comma-joined, same encoding stripe_client.py wrote it with. A single-product
        # "Buy" is a one-item list here, not a separate shape.
        product_ids_raw = session_data.get('metadata', {}).get('product_ids', '')
        product_ids = [pid for pid in product_ids_raw.split(',') if pid]

        if user_id and product_ids:
            try:
                # Order + N entitlements in one transaction, preventing "paid but no access".
                # `processed` is set before the call because create_order_from_checkout
                # commits: the order and the "done" mark must be saved together, or a crash
                # between two commits would let a retry create a second order.
                webhook_event.processed = True
                order = await create_order_from_checkout(
                    session=session,
                    user_id=user_id,
                    stripe_session_id=session_data['id'],
                    stripe_payment_intent_id=session_data.get('payment_intent'),
                    price_amount_cents=session_data['amount_total'],
                    currency=session_data['currency'].upper(),
                    product_ids=product_ids,
                )

                # After commit, never inside the transaction — a failed send must not roll
                # back a successful purchase.
                user_result = await session.execute(select(User).where(User.id == uuid.UUID(user_id)))
                user = user_result.scalar_one_or_none()
                products_result = await session.execute(
                    select(Product).where(Product.id.in_([uuid.UUID(pid) for pid in product_ids]))
                )
                products = list(products_result.scalars().all())
                # Preserve the order the buyer checked out in, not whatever order the DB
                # returned rows in — mostly cosmetic, but a receipt listing items in a
                # different order than the cart is the kind of thing a buyer notices.
                products_by_id = {str(p.id): p for p in products}
                products = [products_by_id[pid] for pid in product_ids if pid in products_by_id]

                frontend_base = settings.frontend_url.rstrip("/")
                library_url = f"{frontend_base}/library"

                contents_by_product, _ = await _resolve_contents_bulk(products, session)

                if user:
                    product_names = [p.name for p in products]
                    # The receipt states each product's own version/last_reviewed_at,
                    # same fact as the buy page's VersionStamp.
                    product_versions = [(p.version, p.last_reviewed_at) for p in products]
                    # Human-readable invoice number for the receipt. The webhook carries
                    # `invoice` only as a bare id, so this needs a second Stripe call —
                    # best-effort, since an absent number is supported and must never
                    # block the buyer's emails.
                    invoice_ref = session_data.get('invoice')
                    invoice_number = None
                    if isinstance(invoice_ref, dict):
                        # Defensive: correct if this is ever called with an expanded session.
                        invoice_number = invoice_ref.get('number')
                    elif isinstance(invoice_ref, str) and invoice_ref:
                        try:
                            invoice_number = stripe.Invoice.retrieve(invoice_ref).get('number')
                        except Exception:  # noqa: BLE001
                            logger.warning(
                                "Could not retrieve Stripe invoice %s for order %s; "
                                "sending the receipt without an invoice number.",
                                invoice_ref,
                                order.id,
                                exc_info=True,
                            )
                    # One receipt for the whole order, however many products it contains.
                    await send_receipt_email(
                        to_email=user.email,
                        order_id=str(order.id),
                        amount_cents=order.total_amount_cents,
                        currency=order.currency,
                        product_names=product_names,
                        primary_link=library_url,
                        order_date=order.created_at,
                        invoice_number=invoice_number,
                        product_versions=product_versions,
                    )
                    # To the owner, not the buyer, and independent of the receipt above:
                    # one failing must not skip the other. One alert per order (not per
                    # product) — the owner reads amount/buyer at a glance, not a list.
                    await send_sale_notification_email(
                        order_id=str(order.id),
                        buyer_email=user.email,
                        amount_cents=order.total_amount_cents,
                        currency=order.currency,
                        product_name=", ".join(product_names) if product_names else "Unknown product",
                    )

                    # access_granted fires once PER PRODUCT — each has its own
                    # "what you now have access to" link, unlike the receipt/welcome pair
                    # above which describe the order as a whole.
                    for product in products:
                        content_items = [
                            {"label": c.label, "href": c.href}
                            for c in contents_by_product.get(str(product.id), [])
                        ]
                        if len(content_items) == 1 and content_items[0]["href"]:
                            primary_link = f"{frontend_base}{content_items[0]['href']}"
                        else:
                            primary_link = library_url
                        await send_access_granted_email(
                            to_email=user.email,
                            product_name=product.name,
                            content_items=content_items,
                            primary_link=primary_link,
                        )

                    # Welcome fires once, alongside access granted, only on a buyer's
                    # first-ever completed order. Still once per ORDER (not per product)
                    # even for a first-order cart with several items.
                    order_count_result = await session.execute(
                        select(func.count())
                        .select_from(Order)
                        .where(Order.user_id == uuid.UUID(user_id), Order.status == OrderStatus.COMPLETED)
                    )
                    is_first_order = order_count_result.scalar_one() <= 1
                    if is_first_order:
                        first_product = products[0] if products else None
                        welcome_content_items = [
                            {"label": c.label, "href": c.href}
                            for p in products
                            for c in contents_by_product.get(str(p.id), [])
                        ]
                        welcome_primary_link = (
                            f"{frontend_base}{welcome_content_items[0]['href']}"
                            if len(products) == 1 and len(welcome_content_items) == 1 and welcome_content_items[0]["href"]
                            else library_url
                        )
                        await send_welcome_email(
                            to_email=user.email,
                            product_name=", ".join(product_names) if product_names else (first_product.name if first_product else "your purchase"),
                            content_items=welcome_content_items,
                            primary_link=welcome_primary_link,
                        )
            except Exception as e:
                await _record_failure(session, event['id'], e)
                raise
        else:
            webhook_event.error_message = "Missing user_id or product_ids in session metadata"
            await session.commit()
    elif event['type'] == 'charge.refunded':
        # A refund issued from the Stripe dashboard must reach the same end state.
        # Stripe has already refunded the charge, so this only catches up local state via
        # `apply_refund` — the same function the admin endpoint calls, minus the Stripe
        # call and admin actor.
        charge = event['data']['object']
        payment_intent_id = charge.get('payment_intent')
        try:
            order = None
            if payment_intent_id:
                order_result = await session.execute(
                    select(Order).where(Order.stripe_payment_intent_id == payment_intent_id)
                )
                order = order_result.scalar_one_or_none()

            if order:
                result = await apply_refund(
                    session, order=order, reason="Refunded via Stripe dashboard", actor=None,
                )
                webhook_event.processed = True
                await session.commit()

                if not result.already_refunded:
                    user_result = await session.execute(select(User).where(User.id == order.user_id))
                    user = user_result.scalar_one_or_none()
                    if user:
                        contents_by_product, _ = await _resolve_contents_bulk(result.revoked_products, session)
                        removed_items = [
                            c.label
                            for product in result.revoked_products
                            for c in contents_by_product.get(str(product.id), [])
                        ] or [p.name for p in result.revoked_products]
                        await send_refund_confirmation_email(
                            to_email=user.email,
                            order_id=str(order.id),
                            amount_cents=order.total_amount_cents,
                            currency=order.currency,
                            removed_items=removed_items,
                        )
            else:
                webhook_event.error_message = f"No order found for payment_intent {payment_intent_id}"
                await session.commit()
        except Exception as e:
            await _record_failure(session, event['id'], e)
            raise
    else:
        webhook_event.processed = True
        await session.commit()

    return {"received": True}
