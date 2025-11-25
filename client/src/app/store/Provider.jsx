'use client';

import Context from './Context';
import CryptoJS from 'crypto-js';

import cookies from 'js-cookie';

import { useEffect, useState } from 'react';
import { requestAuth } from '../config/UserRequest';
import { ToastContainer } from 'react-toastify';
import { requestGetCart } from '../config/CartRequest';

export function Provider({ children }) {
    const [dataUser, setDataUser] = useState({});
    const [cart, setCart] = useState([]);

    const fetchAuth = async () => {
        try {
            const res = await requestAuth();

            const bytes = CryptoJS.AES.decrypt(res.metadata, process.env.NEXT_PUBLIC_SECRET_CRYPTO);
            const originalText = bytes.toString(CryptoJS.enc.Utf8);
            if (!originalText) {
                console.error('Failed to decrypt data');
                return;
            }
            const user = JSON.parse(originalText);
            setDataUser(user);
        } catch (error) {
            console.error('Auth error:', error);
        }
    };

    const fetchCart = async () => {
        try {
            const res = await requestGetCart();
            setCart(res.metadata.cart);
        } catch (error) {
            console.log(error);
        }
    };

    useEffect(() => {
        const token = cookies.get('logged');

        if (!token) {
            return;
        }
        fetchAuth();
        fetchCart();
    }, []);

    return (
        <>
            <Context.Provider
                value={{
                    dataUser,
                    cart,
                    fetchCart,
                }}
            >
                {children}
                <ToastContainer />
            </Context.Provider>
        </>
    );
}
