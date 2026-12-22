import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const isProtectedPage = (path: string) => path.startsWith('/dashboard');
const isPublicAuthRoute = (path: string) => path === '/login' || path === '/register';

const ADMIN_STAFF_ROLES = new Set(['ADMIN', 'TEAM_LEAD', 'DEVELOPMENT_MANAGER']);
const STRICT_ADMIN_ONLY_API_PREFIXES = [
    '/api/admin/admins',
    '/api/admin/reset-data',
    '/api/admin/settings',
    '/api/admin/logs',
];

async function verifyRequestToken(request: NextRequest) {
    const cookieToken = request.cookies.get('auth_token')?.value;
    const authHeader = request.headers.get('authorization');
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = cookieToken || bearerToken;

    if (!token) return null;

    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret-key-change-this');
        const { payload } = await jwtVerify(token, secret);
        return payload as { userId?: string; role?: string; name?: string };
    } catch {
        return null;
    }
}

export async function middleware(request: NextRequest) {
    const path = request.nextUrl.pathname;

    // 1. Protect ALL /api/admin/* endpoints with strict JWT + Role verification
    if (path.startsWith('/api/admin')) {
        const payload = await verifyRequestToken(request);
        if (!payload || !payload.userId || !payload.role) {
            return NextResponse.json(
                { success: false, message: 'Unauthorized: Please sign in first.' },
                { status: 401 }
            );
        }

        // Safe read-only exceptions for authenticated interns viewing their own assets
        if (request.method === 'GET' && path === '/api/admin/ai/image-proxy') {
            return NextResponse.next();
        }
        if (request.method === 'GET' && path === '/api/admin/documents/joining-letter') {
            const targetUserId = request.nextUrl.searchParams.get('userId');
            if (targetUserId && targetUserId === payload.userId) {
                return NextResponse.next();
            }
        }

        if (!ADMIN_STAFF_ROLES.has(payload.role)) {
            return NextResponse.json(
                { success: false, message: 'Forbidden: Administrative privileges required.' },
                { status: 403 }
            );
        }

        // Strict ADMIN-only endpoints (Team Leads / Managers cannot wipe DB or create admins)
        if (
            STRICT_ADMIN_ONLY_API_PREFIXES.some((prefix) => path.startsWith(prefix)) &&
            payload.role !== 'ADMIN'
        ) {
            return NextResponse.json(
                { success: false, message: 'Forbidden: Super Admin access required.' },
                { status: 403 }
            );
        }

        return NextResponse.next();
    }

    // 2. Protect /api/user/* and /api/student/* endpoints (authenticated session + IDOR guard)
    if (path.startsWith('/api/user') || path.startsWith('/api/student')) {
        const payload = await verifyRequestToken(request);
        if (!payload || !payload.userId || !payload.role) {
            return NextResponse.json(
                { success: false, message: 'Unauthorized: Please sign in first.' },
                { status: 401 }
            );
        }

        const queryUserId = request.nextUrl.searchParams.get('userId');
        if (
            queryUserId &&
            queryUserId !== payload.userId &&
            !ADMIN_STAFF_ROLES.has(payload.role)
        ) {
            return NextResponse.json(
                { success: false, message: 'Forbidden: You can only access your own records.' },
                { status: 403 }
            );
        }

        return NextResponse.next();
    }

    // 3. Cache control for protected pages & auth pages
    const response = NextResponse.next();

    if (isProtectedPage(path) || isPublicAuthRoute(path)) {
        response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0');
        response.headers.set('Pragma', 'no-cache');
        response.headers.set('Expires', '0');
        response.headers.set('Surrogate-Control', 'no-store');
    }

    if (path === '/login' && request.nextUrl.searchParams.get('logout')) {
        const logoutResponse = NextResponse.next();
        logoutResponse.cookies.delete('auth_token');
        logoutResponse.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        return logoutResponse;
    }

    return response;
}

export const config = {
    matcher: [
        '/api/admin/:path*',
        '/api/user/:path*',
        '/api/student/:path*',
        '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)',
    ],
};
