import axios from 'axios';

export const request = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    withCredentials: true,
    timeout: 100000000000,
});
