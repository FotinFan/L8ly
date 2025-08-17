import { useQuery } from "@tanstack/react-query";
import { getCurrentUser } from "@/lib/auth";
import ChatInterface from "@/components/chat-interface";

export default function Home() {
  const { data: user, isLoading } = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: getCurrentUser,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-l8ly-green text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null; // This should not happen due to AuthWrapper
  }

  return <ChatInterface user={user} />;
}
