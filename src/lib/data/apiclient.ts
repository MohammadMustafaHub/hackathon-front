import axios, { AxiosError } from "axios";
import { browser } from '$app/environment';
import createAuthRefreshInterceptor from 'axios-auth-refresh';

const apiclient = axios.create({
  baseURL: "http://localhost:5001/",
});

if (browser) {
  apiclient.interceptors.request.use((config) => {
    const token = localStorage.getItem("access_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });
}



export default apiclient;