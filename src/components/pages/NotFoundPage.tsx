import { useNavigate } from "react-router-dom";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="p-6 md:p-10 flex flex-col items-center justify-center min-h-[40vh] text-center">
      <h1 className="text-3xl font-bold text-white mb-2">404</h1>
      <p className="text-slate-400 mb-6">That part of the world hasn't been discovered yet.</p>
      <Button onClick={() => navigate("/")}><RotateCw className="w-4 h-4 mr-2" /> Return to the world</Button>
    </div>
  );
}
