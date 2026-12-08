import { useEffect, useState } from 'react';
import { AuthContext } from './authContext';
import { apiFetch, getToken, setToken, clearToken } from '../api/client';

export default function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(() => Boolean(getToken()));

    // On first load, if a token is already saved, fetch the current user with it.
    useEffect(() => {
        const token = getToken();
        if (!token) {
            return;
        }

        apiFetch('/auth/me')
            .then((data) => setUser(data.user))
            .catch(() => clearToken())
            .finally(() => setLoading(false));
    }, []);

    const login = async (email, password) => {
        const data = await apiFetch('/auth/login', { method: 'POST', body: { email, password } });
        setToken(data.token);
        setUser(data.user);
        return data.user;
    };

    const register = async (name, email, phone, height, weight, password, passwordConfirmation) => {
        const data = await apiFetch('/auth/register', {
            method: 'POST',
            body: {
                name,
                email,
                phone,
                height: Number(height),
                weight: Number(weight),
                password,
                password_confirmation: passwordConfirmation,
            },
        });
        return data.user;
    };

    const updateProfile = async (profile) => {
        const multipart = profile instanceof FormData;
        const data = await apiFetch('/auth/profile', {
            method: multipart ? 'POST' : 'PATCH',
            body: profile,
        });
        setUser(data.user);
        return data.user;
    };

    const logout = async () => {
        try {
            await apiFetch('/auth/logout', { method: 'POST' });
        } catch {
            // Even if the server call fails, the local session still ends.
        } finally {
            clearToken();
            setUser(null);
        }
    };

    const value = { user, loading, login, register, updateProfile, logout };
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}