import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MessageSquare, X } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (user: any) => void;
}

export default function AuthModal({ isOpen, onClose, onAuthSuccess }: AuthModalProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isTransitioning, setIsTransitioning] = useState(false);
  const { toast } = useToast();

  const authMutation = useMutation({
    mutationFn: async (data: { username: string; password: string }) => {
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const payload = isLogin 
        ? { username: data.username, password: data.password }
        : { username: data.username, password_hash: data.password };
      
      const res = await apiRequest("POST", endpoint, payload);
      return res.json();
    },
    onSuccess: (user) => {
      toast({
        title: "Success!",
        description: isLogin ? "Logged in successfully" : "Account created successfully",
      });
      onAuthSuccess(user);
      onClose();
      setUsername("");
      setPassword("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleToggleMode = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setIsLogin(!isLogin);
      setIsTransitioning(false);
    }, 150);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      toast({
        title: "Error",
        description: "Please fill in all fields",
        variant: "destructive",
      });
      return;
    }
    authMutation.mutate({ username, password });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md animate-scale-in">
        <DialogHeader>
          <div className="flex items-center justify-center mb-4 animate-fade-in">
            <div className="w-12 h-12 bg-whatsapp-green rounded-full flex items-center justify-center">
              <MessageSquare className="w-6 h-6 text-white" />
            </div>
          </div>
          <div className={`transition-all duration-300 ease-in-out ${isTransitioning ? 'opacity-0 transform translate-y-2' : 'opacity-100 transform translate-y-0'}`}>
            <DialogTitle className="text-center animate-fade-in-up">
              {isLogin ? "Sign In to ChatFlow" : "Create ChatFlow Account"}
            </DialogTitle>
            <p className="text-center text-whatsapp-text-secondary animate-fade-in-up animate-delay-200">
              Enter your credentials to continue
            </p>
          </div>
        </DialogHeader>

        <div className={`transition-all duration-300 ease-in-out ${isTransitioning ? 'opacity-0 transform translate-y-2' : 'opacity-100 transform translate-y-0'}`}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="animate-slide-in-left">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="focus:ring-whatsapp-green focus:border-whatsapp-green transition-all duration-200"
              />
            </div>
            <div className="animate-slide-in-right">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="focus:ring-whatsapp-green focus:border-whatsapp-green transition-all duration-200"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-whatsapp-green hover:bg-whatsapp-green-dark transform hover:scale-105 transition-all duration-200 animate-fade-in-up"
              disabled={authMutation.isPending}
            >
              {authMutation.isPending ? "Please wait..." : isLogin ? "Sign In" : "Sign Up"}
            </Button>
          </form>

          <div className="text-center animate-fade-in">
            <button
              type="button"
              onClick={handleToggleMode}
              className="text-whatsapp-green hover:underline transition-all duration-200 hover:scale-105"
              disabled={isTransitioning}
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
