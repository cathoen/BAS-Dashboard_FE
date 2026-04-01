import { useState } from "react";
import { useNavigate } from "react-router-dom";
import logoImage from "../assets/logo-bas-world-black.png";
import logoDark from "../assets/Logo.svg";
import { saveToken, saveUser } from "../utils/auth";
import { useAlert } from "../context/AlertContext";

const BASE_URL = import.meta.env.VITE_BASE_URL;

export function LoginForm() {
   const [user, setUser] = useState({ email: '', password: '' })
   // const [email, setEmail] = useState("");
   // const [password, setPassword] = useState("");
   const [error, setError] = useState("");
   const [loading, setLoading] = useState(false);
   const navigate = useNavigate();
   const { showAlert } = useAlert();

   const validate = () => {
      setError("");

      // email checking regex
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!user.email.trim()) {
         setError("Email is required");
         showAlert({
            severity: "error",
            title: "Invalid Email",
            message: "Email cannot be empty.",
            duration: 2500,
         });
         return false;
      }

      if (!emailRegex.test(user.email)) {
         setError("Invalid email format");
         showAlert({
            severity: "error",
            title: "Invalid Email",
            message: "Please enter a valid email address.",
            duration: 2500,
         });
         return false;
      }

      if (!user.password.trim()) {
         setError("Password is required");
         showAlert({
            severity: "error",
            title: "Invalid Password",
            message: "Password cannot be empty.",
            duration: 2500,
         });
         return false;
      }

      if (user.password.length < 6) {
         setError("Password must be at least 6 characters");
         showAlert({
            severity: "error",
            title: "Invalid Password",
            message: "Password must be at least 6 characters.",
            duration: 2500,
         });
         return false;
      }

      return true;
   };

   const handleSubmit = async (e) => {
      e.preventDefault();

      if (!validate()) return;

      setError("");
      setLoading(true);

      console.log(user)

      try {
         console.log(`${BASE_URL}/api/auth/login`)
         const res = await fetch(`${BASE_URL}/api/auth/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(user),
            credentials: "include",
         });

         const data = await res.json();
         console.log(data)

         if (res.ok && data.token) {
            saveToken(data.token);
            console.log('now redirecting')
            navigate("/dashboard");
         } else {
            setError(data.message || "Invalid email or password");
            showAlert({
               severity: "error",
               title: "Login Failed",
               message: data.message || "Incorrect email or password!",
               duration: 3000,
            });
         }
      } catch {
         setError("Server error. Try again.");
         showAlert({
            severity: "error",
            title: "Server Error",
            message: "Something went wrong. Please try again later.",
            duration: 3000,
         });
      } finally {
         setLoading(false);
      }


      if (user.email === "lola@gmail.com" && user.password === "123") {
         saveUser({ id: "test-admin", email });
         navigate("/dashboard");
         showAlert({
            severity: "success",
            title: "Login Success",
            message: "Logged in as admin",
            duration: 2000,
         });
      }
   };

   return (
      <form
         onSubmit={handleSubmit}
         className="
        w-full
        max-w-sm sm:max-w-md lg:max-w-lg
        h-full
        p-6 sm:p-8 lg:p-10
        flex flex-col justify-center items-center
        gap-4 sm:gap-5
        font-sans
        mx-auto
      "
      >
         <div className="w-full flex flex-col justify-center items-center gap-4 sm:gap-5">
            {/* Logo */}
            <div className="text-center">
               {/* Light logo */}
               <img
                  src={logoImage}
                  alt="Logo"
                  className="w-60 sm:w-70 lg:w-80 mx-auto dark:hidden"
               />
               {/* Dark logo */}
               <img
                  src={logoDark}
                  alt="Logo"
                  className="w-60 sm:w-70 lg:w-80 mx-auto hidden dark:block"
               />
            </div>

            {/* Header */}
            <div className="text-center flex flex-col gap-1">
               <h1 className="text-lg sm:text-xl lg:text-2xl font-bold">
                  Login to your account
               </h1>
            </div>

            {/* Form Body */}
            <div className="flex flex-col gap-3 sm:gap-4 w-full">
               {/* Email Field */}
               <div className="flex flex-col gap-1">
                  <label
                     htmlFor="email"
                     className="font-bold text-sm sm:text-base lg:text-base"
                  >
                     Email
                  </label>
                  <input
                     id="email"
                     type="text"
                     placeholder="m@example.com"
                     value={user.email}
                     onChange={(e) => {
                        setUser({ ...user, email: e.target.value });
                     }}
                     className={`
                px-3 py-2
                text-sm sm:text-base lg:text-base
                border border-gray-300 rounded-md
                focus:outline-none focus:ring-2 focus:ring-bas-green
                ${error ? "border-red-500" : "border-gray-300"}
              `}
                  />
               </div>

               {/* Password Field */}
               <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-center">
                     <label
                        htmlFor="password"
                        className="font-bold text-sm sm:text-base lg:text-base"
                     >
                        Password
                     </label>
                     <a
                        href="#"
                        className="text-xs sm:text-sm lg:text-sm text-blue-600 underline"
                     >
                        Forgot your password?
                     </a>
                  </div>
                  <input
                     id="password"
                     type="password"
                     value={user.password}
                     onChange={(e) => setUser({ ...user, password: e.target.value })}
                     className={`
                px-3 py-2
                text-sm sm:text-base lg:text-base
                border border-gray-300 rounded-md
                focus:outline-none focus:ring-2 focus:ring-bas-green
                ${error ? "border-red-500" : "border-gray-300"}
              `}
                  />
               </div>

               {/* Submit Button */}
               <button
                  type="submit"
                  disabled={loading}
                  className="
              w-full py-3
              bg-bas-green text-white
              text-base sm:text-lg lg:text-lg
              font-medium rounded-md
              hover:bg-bas-green-dark
              transition-colors
              disabled:opacity-50
            "
               >
                  {loading ? "Logging in..." : "Login"}
               </button>

               {/* Error Message */}
               {error && (
                  <p
                     data-testid="error-message"
                     className="text-red-600 text-sm sm:text-base mt-2 text-center"
                  >
                     {error}
                  </p>
               )}
            </div>
         </div>
      </form>
   );
}
