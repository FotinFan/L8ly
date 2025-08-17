import { useState, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/schema";
import { X, Upload, Palette } from "lucide-react";

interface ProfileSettingsProps {
  isOpen: boolean;
  onClose: () => void;
  user: User;
}

const colorOptions = [
  "#26bf40", // L8ly Green (default)
  "#ff6b6b", // Red
  "#4ecdc4", // Teal
  "#45b7d1", // Blue
  "#f9ca24", // Yellow
  "#f0932b", // Orange
  "#eb4d4b", // Dark Red
  "#6c5ce7", // Purple
  "#fd79a8", // Pink
  "#00b894", // Green
];

export default function ProfileSettings({ isOpen, onClose, user }: ProfileSettingsProps) {
  const [selectedColor, setSelectedColor] = useState(user.accentColor || "#26bf40");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { accentColor?: string }) => {
      const res = await apiRequest("PATCH", "/api/auth/profile", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Profile updated",
        description: "Your accent color has been saved",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await fetch('/api/auth/avatar', {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) throw new Error('Upload failed');
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      setAvatarPreview(null);
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been saved",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Upload failed",
        description: error.message,
        variant: "destructive",
      });
      setAvatarPreview(null);
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 5MB",
          variant: "destructive",
        });
        return;
      }

      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid file type",
          description: "Please select an image file",
          variant: "destructive",
        });
        return;
      }

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setAvatarPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // Upload immediately
      uploadAvatarMutation.mutate(file);
    }
  };

  const handleColorChange = () => {
    if (selectedColor !== user.accentColor) {
      updateProfileMutation.mutate({ accentColor: selectedColor });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-l8ly-dark border-l8ly-grey">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-semibold text-l8ly-green">
            Profile Settings
          </CardTitle>
          <Button
            onClick={onClose}
            className="bg-l8ly-grey hover:bg-l8ly-light-grey text-white p-2"
            data-testid="button-close-profile"
          >
            <X size={16} />
          </Button>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Avatar Section */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-white">Avatar Picture</Label>
            <div className="flex items-center space-x-4">
              <div className="w-16 h-16 bg-l8ly-grey rounded-full flex items-center justify-center overflow-hidden">
                {avatarPreview ? (
                  <img 
                    src={avatarPreview} 
                    alt="Avatar preview" 
                    className="w-full h-full object-cover"
                  />
                ) : user.avatarUrl ? (
                  <img 
                    src={user.avatarUrl} 
                    alt="Current avatar" 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-l8ly-light-grey text-lg font-medium">
                    {user.username.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <div className="flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  data-testid="input-avatar"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadAvatarMutation.isPending}
                  className="bg-l8ly-green hover:bg-green-600 text-black w-full"
                  data-testid="button-upload-avatar"
                >
                  <Upload size={16} className="mr-2" />
                  {uploadAvatarMutation.isPending ? "Uploading..." : "Upload Image"}
                </Button>
                <p className="text-xs text-l8ly-light-grey mt-1">
                  Max 5MB • JPG, PNG, GIF, WebP
                </p>
              </div>
            </div>
          </div>

          {/* Accent Color Section */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-white">Message Accent Color</Label>
            <div className="grid grid-cols-5 gap-2">
              {colorOptions.map((color) => (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  className={`w-10 h-10 rounded-full border-2 transition-all ${
                    selectedColor === color 
                      ? "border-white scale-110" 
                      : "border-l8ly-light-grey hover:border-white hover:scale-105"
                  }`}
                  style={{ backgroundColor: color }}
                  data-testid={`color-option-${color}`}
                />
              ))}
            </div>
            <div className="flex items-center space-x-2">
              <Palette size={16} className="text-l8ly-light-grey" />
              <span className="text-sm text-l8ly-light-grey">
                Selected: {selectedColor}
              </span>
            </div>
          </div>

          {/* Save Button */}
          <Button
            onClick={handleColorChange}
            disabled={selectedColor === user.accentColor || updateProfileMutation.isPending}
            className="w-full bg-l8ly-green hover:bg-green-600 text-black"
            data-testid="button-save-color"
          >
            {updateProfileMutation.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}