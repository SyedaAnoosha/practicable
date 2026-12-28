import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { queryKeys } from '@/lib/query/keys'

interface Certificate {
  id: string
  course_title: string
  issued_at: string
  verification_code: string
  revoked: boolean
}

/** Pass `enabled: false` on public pages until there is a certificate to look up. A
 * signed-out visitor's request gets a 401, which lib/api/client.ts treats as an expired
 * session and answers by sending them to /sign-in. */
export function useCertificates({ enabled = true } = {}) {
  return useQuery<Certificate[]>({
    queryKey: [...queryKeys.me.library(), 'certificates'],
    queryFn: () => api.get<Certificate[]>('/me/certificates').then((r) => r.data),
    enabled,
  })
}
