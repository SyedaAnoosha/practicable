import { Suspense, lazy } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'

import RootLayout from '@/routes/_layouts/RootLayout'
import MarketingLayout from '@/routes/_layouts/MarketingLayout'
import CatalogueLayout from '@/routes/_layouts/CatalogueLayout'
import AuthLayout from '@/routes/_layouts/AuthLayout'
import MemberLayout from '@/routes/_layouts/MemberLayout'
import AdminLayout from '@/routes/_layouts/AdminLayout'

// ── Eagerly loaded ─────────────────────────────────────────────────────────
// Only the landing page and the two error pages. Every other page downloads when it is
// opened, which keeps the entry file inside the 180KB budget CI checks.
import { Home } from '@/pages/Home'
import { NotFound } from '@/pages/NotFound'
import { RouteError } from '@/pages/RouteError'

// ── Lazy loaded ────────────────────────────────────────────────────────────
const VerifyCertificate = lazy(() => import('@/pages/VerifyCertificate').then((m) => ({ default: m.VerifyCertificate })))
const SearchPage = lazy(() => import('@/pages/SearchPage').then((m) => ({ default: m.SearchPage })))
const About = lazy(() => import('@/pages/About').then((m) => ({ default: m.About })))
const SystemExplainer = lazy(() => import('@/pages/SystemExplainer').then((m) => ({ default: m.SystemExplainer })))
const Contact = lazy(() => import('@/pages/Contact').then((m) => ({ default: m.Contact })))
const Dashboard = lazy(() => import('@/pages/Dashboard').then((m) => ({ default: m.Dashboard })))
const Library = lazy(() => import('@/pages/Library').then((m) => ({ default: m.Library })))
const Saved = lazy(() => import('@/pages/Saved').then((m) => ({ default: m.Saved })))
const Question = lazy(() => import('@/pages/Question').then((m) => ({ default: m.Question })))
const QuestionsCatalogue = lazy(() => import('@/pages/QuestionsCatalogue').then((m) => ({ default: m.QuestionsCatalogue })))
const CoursesCatalogue = lazy(() => import('@/pages/CoursesCatalogue').then((m) => ({ default: m.CoursesCatalogue })))
const CourseDetail = lazy(() => import('@/pages/CourseDetail').then((m) => ({ default: m.CourseDetail })))
const TemplatesCatalogue = lazy(() => import('@/pages/TemplatesCatalogue').then((m) => ({ default: m.TemplatesCatalogue })))
const Store = lazy(() => import('@/pages/Store').then((m) => ({ default: m.Store })))
const PackDetail = lazy(() => import('@/pages/PackDetail').then((m) => ({ default: m.PackDetail })))
const PacksCatalogue = lazy(() => import('@/pages/PacksCatalogue').then((m) => ({ default: m.PacksCatalogue })))
const Terms = lazy(() => import('@/pages/legal/Terms').then((m) => ({ default: m.Terms })))
const Privacy = lazy(() => import('@/pages/legal/Privacy').then((m) => ({ default: m.Privacy })))
const Refunds = lazy(() => import('@/pages/legal/Refunds').then((m) => ({ default: m.Refunds })))
const SignIn = lazy(() => import('@/pages/SignIn').then((m) => ({ default: m.SignIn })))
const SignUp = lazy(() => import('@/pages/SignUp').then((m) => ({ default: m.SignUp })))
const ForgotPassword = lazy(() => import('@/pages/ForgotPassword').then((m) => ({ default: m.ForgotPassword })))
const ResetPassword = lazy(() => import('@/pages/ResetPassword').then((m) => ({ default: m.ResetPassword })))
const AccountShell = lazy(() => import('@/pages/account/AccountShell').then((m) => ({ default: m.AccountShell })))
const AccountProfile = lazy(() => import('@/pages/account/AccountProfile').then((m) => ({ default: m.AccountProfile })))
const AccountSecurity = lazy(() => import('@/pages/account/AccountSecurity').then((m) => ({ default: m.AccountSecurity })))
const AccountPurchases = lazy(() => import('@/pages/account/AccountPurchases').then((m) => ({ default: m.AccountPurchases })))
const AccountNotifications = lazy(() => import('@/pages/account/AccountNotifications').then((m) => ({ default: m.AccountNotifications })))
const AccountDataPrivacy = lazy(() => import('@/pages/account/AccountDataPrivacy').then((m) => ({ default: m.AccountDataPrivacy })))

// Admin bundle never in a learner's download.
// Mux player, rich text editor, and Stripe checkout are dynamically imported.
const Learn = lazy(() => import('@/pages/Learn').then((m) => ({ default: m.Learn })))
const Lesson = lazy(() => import('@/pages/Lesson').then((m) => ({ default: m.Lesson })))
const ProductBuy = lazy(() => import('@/pages/ProductBuy').then((m) => ({ default: m.ProductBuy })))
const CheckoutSuccess = lazy(() => import('@/pages/CheckoutSuccess').then((m) => ({ default: m.CheckoutSuccess })))
const CheckoutCancel = lazy(() => import('@/pages/CheckoutCancel').then((m) => ({ default: m.CheckoutCancel })))
const Purchases = lazy(() => import('@/pages/Purchases').then((m) => ({ default: m.Purchases })))
const AssessmentPage = lazy(() =>
  import('@/pages/AssessmentPage').then((m) => ({ default: m.default })),
)
const Template = lazy(() => import('@/pages/Template').then((m) => ({ default: m.Template })))

// Admin pages — the largest split. Never loaded for non-admin users.
const AdminQuestions = lazy(() => import('@/pages/admin/AdminQuestions').then((m) => ({ default: m.AdminQuestions })))
const AdminTemplates = lazy(() => import('@/pages/admin/AdminTemplates').then((m) => ({ default: m.AdminTemplates })))
const AdminCourses = lazy(() => import('@/pages/admin/AdminCourses').then((m) => ({ default: m.AdminCourses })))
const AdminOrders = lazy(() => import('@/pages/admin/AdminOrders').then((m) => ({ default: m.AdminOrders })))
const AdminContact = lazy(() => import('@/pages/admin/AdminContact').then((m) => ({ default: m.AdminContact })))
const AdminMetrics = lazy(() => import('@/pages/admin/AdminMetrics').then((m) => ({ default: m.AdminMetrics })))
const AdminMedia = lazy(() => import('@/pages/admin/AdminMedia').then((m) => ({ default: m.AdminMedia })))
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers').then((m) => ({ default: m.AdminUsers })))
const AdminAudit = lazy(() => import('@/pages/admin/AdminAudit').then((m) => ({ default: m.AdminAudit })))
const AdminLeads = lazy(() => import('@/pages/admin/AdminLeads').then((m) => ({ default: m.AdminLeads })))
const AdminSettings = lazy(() => import('@/pages/admin/AdminSettings').then((m) => ({ default: m.AdminSettings })))
const AdminPromotions = lazy(() => import('@/pages/admin/AdminPromotions').then((m) => ({ default: m.AdminPromotions })))
const AdminPacks = lazy(() => import('@/pages/admin/AdminPacks').then((m) => ({ default: m.AdminPacks })))
const AdminReviews = lazy(() => import('@/pages/admin/AdminReviews').then((m) => ({ default: m.AdminReviews })))
const AdminAssessments = lazy(() =>
  import('@/pages/admin/AdminAssessments').then((m) => ({ default: m.AdminAssessments })),
)
const LessonWriteScreen = lazy(() =>
  import('@/pages/admin/LessonWriteScreen').then((m) => ({ default: m.LessonBodyWriteScreen })),
)
const BlockTextWriteScreen = lazy(() =>
  import('@/pages/admin/LessonWriteScreen').then((m) => ({ default: m.BlockTextWriteScreen })),
)

/** Minimal loading indicator for lazy routes. Kept deliberately lightweight:
 * no skeleton, no animation, just text — the route should arrive in <200ms. */
function RouteLoading() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center">
      <p className="text-sm text-muted-foreground">Loading…</p>
    </div>
  )
}

// react-router v8, data mode.
const router = createBrowserRouter([
  {
    element: <RootLayout />,
    /* Without this, anything thrown while rendering a route — and every unmatched URL —
       surfaces react-router's built-in developer screen to real visitors. It sits on
       the root so it covers every branch below, and `RouteError` hands a 404 off to
       the proper not-found page rather than calling a wrong address a crash. */
    errorElement: <RouteError />,
    children: [
      {
        element: <MarketingLayout />,
        // The landing page keeps public chrome even for signed-in visitors — members
        // already have /dashboard as their home.
        children: [
          { path: '/', element: <Home /> },
          // Marketing chrome, not the catalogue sidebar: contact is a public page a
          // visitor reaches from the footer, and a member reaching it mid-session is
          // still asking the business a question rather than browsing content.
          { path: '/search', element: <Suspense fallback={<RouteLoading />}><SearchPage /></Suspense> },
          { path: '/verify/:code', element: <Suspense fallback={<RouteLoading />}><VerifyCertificate /></Suspense> },
          { path: '/about', element: <Suspense fallback={<RouteLoading />}><About /></Suspense> },
          { path: '/system', element: <Suspense fallback={<RouteLoading />}><SystemExplainer /></Suspense> },
          { path: '/contact', element: <Suspense fallback={<RouteLoading />}><Contact /></Suspense> },
          // Draft legal pages, marketing chrome like Contact above: reachable from the
          // footer, no account needed to read them.
          { path: '/legal/terms', element: <Suspense fallback={<RouteLoading />}><Terms /></Suspense> },
          { path: '/legal/privacy', element: <Suspense fallback={<RouteLoading />}><Privacy /></Suspense> },
          { path: '/legal/refunds', element: <Suspense fallback={<RouteLoading />}><Refunds /></Suspense> },
          /* Catch-all. Inside MarketingLayout so a mistyped URL keeps the site's
             header and footer — the fastest way out of a dead end is the navigation
             the visitor already knows, not a bare page with one link on it. Must stay
             last: react-router matches in order and '*' matches everything. */
          { path: '*', element: <NotFound /> },
        ],
      },
      {
        // Public routes a signed-in member also lives in, so they keep the member
        // sidebar rather than dropping back into marketing chrome mid-session.
        element: <CatalogueLayout />,
        children: [
          { path: '/questions', element: <Suspense fallback={<RouteLoading />}><QuestionsCatalogue /></Suspense> },
          { path: '/questions/:slug', element: <Suspense fallback={<RouteLoading />}><Question /></Suspense> },
          // Public product/syllabus pages, distinct from /learn/… below: browsing what
          // a course contains before buying needs no account.
          { path: '/courses', element: <Suspense fallback={<RouteLoading />}><CoursesCatalogue /></Suspense> },
          { path: '/courses/:slug', element: <Suspense fallback={<RouteLoading />}><CourseDetail /></Suspense> },
          { path: '/templates', element: <Suspense fallback={<RouteLoading />}><TemplatesCatalogue /></Suspense> },
          { path: '/packs', element: <Suspense fallback={<RouteLoading />}><PacksCatalogue /></Suspense> },
          // Public: the free lead-magnet template must be reachable with no account.
          // Paid templates here show a buy/sign-in prompt instead of a download.
          { path: '/templates/:templateId', element: <Suspense fallback={<RouteLoading />}><Template /></Suspense> },
          // The storefront: three labelled content types. Individual catalogues above
          // stay reachable directly; /store is the index introducing all three at once.
          { path: '/store', element: <Suspense fallback={<RouteLoading />}><Store /></Suspense> },
          // The domain-pack product page. Public like every other product page: reading
          // what a pack contains needs no account, and the questions it lists are free.
          { path: '/store/packs/:slug', element: <Suspense fallback={<RouteLoading />}><PackDetail /></Suspense> },
          // No standalone pricing page — one-time prices for every product live on
          // /store instead (see Store.tsx's bundle callout and footer). A bare
          // redirect, not a 404, for anyone with the old link.
          { path: '/pricing', element: <Navigate to="/store" replace /> },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: '/sign-in', element: <Suspense fallback={<RouteLoading />}><SignIn /></Suspense> },
          { path: '/sign-up', element: <Suspense fallback={<RouteLoading />}><SignUp /></Suspense> },
          { path: '/forgot-password', element: <Suspense fallback={<RouteLoading />}><ForgotPassword /></Suspense> },
          // Lands here from the emailed link; Supabase's client establishes the
          // recovery session from the URL fragment before this route ever renders
          // (see ResetPassword.tsx's own comment for the full mechanism).
          { path: '/reset-password', element: <Suspense fallback={<RouteLoading />}><ResetPassword /></Suspense> },
        ],
      },
      {
        element: <MemberLayout />,
        children: [
          { path: '/dashboard', element: <Suspense fallback={<RouteLoading />}><Dashboard /></Suspense> },
          // Purchased items across all types, with progress and resume.
          { path: '/library', element: <Suspense fallback={<RouteLoading />}><Library /></Suspense> },
          // W5-R5: the saved-items list. Bookmarks were savable but not
          // browsable until this route existed.
          { path: '/saved', element: <Suspense fallback={<RouteLoading />}><Saved /></Suspense> },
          // The full learning interface. The bare /lessons/:lessonId player stays for
          // any lesson that isn't part of a module/course.
          { path: '/learn/:courseSlug/:lessonSlug', element: <Suspense fallback={<RouteLoading />}><Learn /></Suspense> },
          { path: '/lessons/:lessonId', element: <Suspense fallback={<RouteLoading />}><Lesson /></Suspense> },
          // Account required before purchase, so these share the gated content's guard.
          { path: '/buy/:slug', element: <Suspense fallback={<RouteLoading />}><ProductBuy /></Suspense> },
          { path: '/checkout/success', element: <Suspense fallback={<RouteLoading />}><CheckoutSuccess /></Suspense> },
          { path: '/checkout/cancel', element: <Suspense fallback={<RouteLoading />}><CheckoutCancel /></Suspense> },
          { path: '/purchases', element: <Suspense fallback={<RouteLoading />}><Purchases /></Suspense> },
          { path: '/modules/:moduleId/assessment', element: <Suspense fallback={<RouteLoading />}><AssessmentPage /></Suspense> },
          // Account shell with routed sub-pages
          {
            path: '/account',
            element: <Suspense fallback={<RouteLoading />}><AccountShell /></Suspense>,
            children: [
              { index: true, element: <Suspense fallback={<RouteLoading />}><AccountProfile /></Suspense> },
              { path: 'profile', element: <Suspense fallback={<RouteLoading />}><AccountProfile /></Suspense> },
              { path: 'security', element: <Suspense fallback={<RouteLoading />}><AccountSecurity /></Suspense> },
              { path: 'purchases', element: <Suspense fallback={<RouteLoading />}><AccountPurchases /></Suspense> },
              { path: 'notifications', element: <Suspense fallback={<RouteLoading />}><AccountNotifications /></Suspense> },
              { path: 'data', element: <Suspense fallback={<RouteLoading />}><AccountDataPrivacy /></Suspense> },
            ],
          },
        ],
      },
      {
        // The content editor. AdminLayout checks the role for a clean message, but the
        // real boundary is server-side require_admin on every /admin/* route.
        // ALL admin pages are lazy — the admin bundle never ships to a learner.
        element: <AdminLayout />,
        children: [
          { path: '/admin', element: <Suspense fallback={<RouteLoading />}><AdminQuestions /></Suspense> },
          { path: '/admin/questions', element: <Suspense fallback={<RouteLoading />}><AdminQuestions /></Suspense> },
          { path: '/admin/courses', element: <Suspense fallback={<RouteLoading />}><AdminCourses /></Suspense> },
          // Full-screen "Write" editor — its own route rather than a modal, so
          // it has Back/Cancel/Save and is reachable/refreshable by URL. Still nested
          // under AdminLayout (keeps the admin nav bar and the is_admin guard, same as
          // every other /admin/* route) — "full screen" means its own routed page, not
          // escaping the admin shell entirely.
          { path: '/admin/courses/:courseId/lessons/:lessonId/write', element: <Suspense fallback={<RouteLoading />}><LessonWriteScreen /></Suspense> },
          { path: '/admin/courses/:courseId/blocks/:blockId/write', element: <Suspense fallback={<RouteLoading />}><BlockTextWriteScreen /></Suspense> },
          { path: '/admin/templates', element: <Suspense fallback={<RouteLoading />}><AdminTemplates /></Suspense> },
          { path: '/admin/packs', element: <Suspense fallback={<RouteLoading />}><AdminPacks /></Suspense> },
          { path: '/admin/media', element: <Suspense fallback={<RouteLoading />}><AdminMedia /></Suspense> },
          { path: '/admin/contact', element: <Suspense fallback={<RouteLoading />}><AdminContact /></Suspense> },
          { path: '/admin/orders', element: <Suspense fallback={<RouteLoading />}><AdminOrders /></Suspense> },
          { path: '/admin/metrics', element: <Suspense fallback={<RouteLoading />}><AdminMetrics /></Suspense> },
          { path: '/admin/users', element: <Suspense fallback={<RouteLoading />}><AdminUsers /></Suspense> },
          { path: '/admin/audit', element: <Suspense fallback={<RouteLoading />}><AdminAudit /></Suspense> },
          { path: '/admin/leads', element: <Suspense fallback={<RouteLoading />}><AdminLeads /></Suspense> },
          { path: '/admin/settings', element: <Suspense fallback={<RouteLoading />}><AdminSettings /></Suspense> },
          { path: '/admin/promotions', element: <Suspense fallback={<RouteLoading />}><AdminPromotions /></Suspense> },
          { path: '/admin/reviews', element: <Suspense fallback={<RouteLoading />}><AdminReviews /></Suspense> },
          { path: '/admin/assessments', element: <Suspense fallback={<RouteLoading />}><AdminAssessments /></Suspense> },
        ],
      },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}
