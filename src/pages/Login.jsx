import { LoginForm } from "../components/LoginForm";
import loginImage from "../assets/login-image.png";

export default function Login() {
   return (
      <div className="flex w-screen h-screen overflow-hidden flex-col md:flex-row">
         {/* Left Image */}
         <div className="flex-1 flex justify-center items-center overflow-hidden h-1/2 md:h-auto">
            <img
               src={loginImage}
               alt="Login Visual"
               className="h-full w-auto object-cover block"
            />
         </div>

         {/* Right Login Form */}
         <div className="flex-1 flex justify-center items-center overflow-hidden h-1/2 md:h-auto">
            <LoginForm />
         </div>
      </div>
   );
}
