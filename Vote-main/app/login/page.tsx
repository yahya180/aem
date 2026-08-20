import LoginForm from "./login-form";   

export default function LoginPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-start pt-16 bg-slate-900 p-4">
      
      <img 
        src="/aem.png" 
        alt="Logo Association" 
        className="w-24 h-24 mb-4 rounded-full border-4 border-white-500 object-cover shadow-lg shadow-yellow-500/20"
      />
      
      <div className="mb-4 text-center">
        <h1 className="text-2xl font-bold text-white">
          الإنتخابات السنوية 
        </h1>
        <h2 className="mt-2 text-lg text-blue-300">
          لرابطة الطلاب الموريتانيين في المغرب - الرباط
        </h2>
      </div>
      
      <LoginForm />
    </div>
  );
}