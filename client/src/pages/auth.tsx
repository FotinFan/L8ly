import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { login, register } from "@/lib/auth";

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useMutation({
    mutationFn: login,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Login failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const registerMutation = useMutation({
    mutationFn: register,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Registration failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    if (isLogin) {
      const emailOrUsername = formData.get("emailOrUsername") as string;
      const password = formData.get("password") as string;
      loginMutation.mutate({ emailOrUsername, password });
    } else {
      const username = formData.get("username") as string;
      const email = formData.get("email") as string;
      const password = formData.get("password") as string;
      registerMutation.mutate({ username, email, password });
    }
  };

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-l8ly-dark border-l8ly-grey">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-semibold text-l8ly-green mb-2">
            L8ly
          </CardTitle>
          <p className="text-l8ly-light-grey">Join the conversation</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="text-xl font-medium mb-4" data-testid="auth-title">
              {isLogin ? "Sign In" : "Create Account"}
            </h2>

            {!isLogin && (
              <div>
                <Label htmlFor="email" className="text-sm font-medium">
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter email"
                  required
                  className="bg-l8ly-grey border-l8ly-light-grey text-white placeholder:text-gray-400 focus:border-l8ly-green"
                  data-testid="input-email"
                />
              </div>
            )}

            {!isLogin && (
              <div>
                <Label htmlFor="username" className="text-sm font-medium">
                  Username
                </Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  placeholder="Choose username"
                  required
                  className="bg-l8ly-grey border-l8ly-light-grey text-white placeholder:text-gray-400 focus:border-l8ly-green"
                  data-testid="input-username"
                />
              </div>
            )}

            {isLogin && (
              <div>
                <Label htmlFor="emailOrUsername" className="text-sm font-medium">
                  Email or Username
                </Label>
                <Input
                  id="emailOrUsername"
                  name="emailOrUsername"
                  type="text"
                  placeholder="Enter email or username"
                  required
                  className="bg-l8ly-grey border-l8ly-light-grey text-white placeholder:text-gray-400 focus:border-l8ly-green"
                  data-testid="input-email-or-username"
                />
              </div>
            )}

            <div>
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={isLogin ? "Enter password" : "Create password"}
                required
                className="bg-l8ly-grey border-l8ly-light-grey text-white placeholder:text-gray-400 focus:border-l8ly-green"
                data-testid="input-password"
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-l8ly-green hover:bg-green-600 text-black font-medium"
              disabled={loginMutation.isPending || registerMutation.isPending}
              data-testid="button-submit"
            >
              {isLogin ? "Sign In" : "Create Account"}
            </Button>
          </form>

          <p className="text-center mt-4 text-l8ly-light-grey">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => setIsLogin(!isLogin)}
              className="text-l8ly-green hover:text-green-400 font-medium"
              data-testid="button-toggle-auth"
            >
              {isLogin ? "Sign up" : "Sign in"}
            </button>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
