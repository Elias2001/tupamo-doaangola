import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Share2, MessageCircle, Facebook, Link, Check } from "lucide-react";
import { toast } from "sonner";

interface Campaign {
  id: string;
  title: string;
  description: string;
  blood_type: string | null;
  location: string | null;
}

interface ShareCampaignButtonsProps {
  campaign: Campaign;
}

export function ShareCampaignButtons({ campaign }: ShareCampaignButtonsProps) {
  const [copied, setCopied] = useState(false);

  const baseUrl = window.location.origin;
  const campaignUrl = `${baseUrl}/campaign/${campaign.id}`;
  
  const bloodTypeText = campaign.blood_type 
    ? `Precisamos de doadores de sangue tipo ${campaign.blood_type}` 
    : "Precisamos de doadores de todos os tipos sanguíneos";
  
  const locationText = campaign.location ? ` em ${campaign.location}` : "";
  
  const shareMessage = `🩸 ${campaign.title}\n\n${bloodTypeText}${locationText}.\n\nSua doação pode salvar até 3 vidas! Participe:\n${campaignUrl}`;

  const shareWhatsApp = () => {
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
    window.open(whatsappUrl, "_blank");
  };

  const shareFacebook = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(campaignUrl)}&quote=${encodeURIComponent(shareMessage)}`;
    window.open(facebookUrl, "_blank", "width=600,height=400");
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(campaignUrl);
      setCopied(true);
      toast.success("Link copiado!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast.error("Erro ao copiar link");
    }
  };

  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: campaign.title,
          text: shareMessage,
          url: campaignUrl,
        });
      } catch (error) {
        if ((error as Error).name !== "AbortError") {
          toast.error("Erro ao compartilhar");
        }
      }
    }
  };

  // Use native share on mobile if available
  if (navigator.share) {
    return (
      <Button variant="outline" size="sm" onClick={nativeShare}>
        <Share2 className="mr-2 h-4 w-4" />
        Compartilhar
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <Share2 className="mr-2 h-4 w-4" />
          Compartilhar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={shareWhatsApp} className="cursor-pointer">
          <MessageCircle className="mr-2 h-4 w-4 text-green-500" />
          WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onClick={shareFacebook} className="cursor-pointer">
          <Facebook className="mr-2 h-4 w-4 text-blue-600" />
          Facebook
        </DropdownMenuItem>
        <DropdownMenuItem onClick={copyLink} className="cursor-pointer">
          {copied ? (
            <Check className="mr-2 h-4 w-4 text-success" />
          ) : (
            <Link className="mr-2 h-4 w-4" />
          )}
          {copied ? "Copiado!" : "Copiar Link"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
