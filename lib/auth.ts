import { jwtDecode } from 'jwt-decode';

interface DecodedToken {
    is_staff: boolean;
    email: string;
    exp: number;
    user_id: number;
}

export function getDecodedToken(): DecodedToken | null {
    if (typeof window === 'undefined') return null;
    const token = localStorage.getItem('access');
    if (!token) return null;
    try {
        return jwtDecode<DecodedToken>(token);
    } catch {
        return null;
    }
}

export function isTokenExpired(): boolean {
    const decoded = getDecodedToken();
    if (!decoded) return true;
    return decoded.exp * 1000 < Date.now();
}

export function isAdmin(): boolean {
    const decoded = getDecodedToken();
    return !!decoded?.is_staff && !isTokenExpired();
}