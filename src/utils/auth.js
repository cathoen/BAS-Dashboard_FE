export const saveUser = (user) =>
   localStorage.setItem("user", JSON.stringify(user));

export const saveToken = (token) => localStorage.setItem("token", token);

export const getToken = () => {
   try {
      return localStorage.getItem("token");
   } catch {
      return null;
   }
};

const BASE_URL = import.meta.env.VITE_BASE_URL;

export const getUser = async (token) => {
   const response = await fetch(`${BASE_URL}/api/auth/user`, {
      headers: {
         "Content-Type": "application/json",
         Authorization: `Bearer ${token}`,
      },
   });
   if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
   }
   const data = await response.json();
   return data;
};

export const isLoggedIn = () => !!getUser();

export const logout = () => localStorage.removeItem("user");
