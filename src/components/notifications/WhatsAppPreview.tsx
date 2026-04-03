import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, Phone, AlertTriangle, Check, Clock } from "lucide-react";
import { toast } from "sonner";

interface WhatsAppPreviewProps {
  defaultMessage?: string;
  recipientName?: string;
  recipientPhone?: string;
}

interface Message {
  id: string;
  text: string;
  time: string;
  status: "sent" | "delivered" | "read";
  isOutgoing: boolean;
}

export function WhatsAppPreview({ 
  defaultMessage = "", 
  recipientName = "Doador",
  recipientPhone = "+244 9XX XXX XXX"
}: WhatsAppPreviewProps) {
  const [phone, setPhone] = useState(recipientPhone);
  const [message, setMessage] = useState(defaultMessage);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);

  const handleSendSimulation = async () => {
    if (!message.trim()) {
      toast.error("Digite uma mensagem");
      return;
    }

    setIsSending(true);
    
    // Simulate sending delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const newMessage: Message = {
      id: Date.now().toString(),
      text: message,
      time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      status: "sent",
      isOutgoing: true,
    };
    
    setMessages(prev => [...prev, newMessage]);
    setMessage("");
    setIsSending(false);
    
    toast.success("Mensagem simulada enviada!", {
      description: "Esta é uma simulação. A integração real requer WhatsApp Business API."
    });

    // Simulate status updates
    setTimeout(() => {
      setMessages(prev => 
        prev.map(m => m.id === newMessage.id ? { ...m, status: "delivered" } : m)
      );
    }, 2000);

    setTimeout(() => {
      setMessages(prev => 
        prev.map(m => m.id === newMessage.id ? { ...m, status: "read" } : m)
      );
    }, 4000);
  };

  const getStatusIcon = (status: Message["status"]) => {
    switch (status) {
      case "sent":
        return <Check className="h-3 w-3" />;
      case "delivered":
        return <div className="flex"><Check className="h-3 w-3" /><Check className="h-3 w-3 -ml-1" /></div>;
      case "read":
        return <div className="flex text-blue-500"><Check className="h-3 w-3" /><Check className="h-3 w-3 -ml-1" /></div>;
    }
  };

  const templateMessages = [
    {
      title: "Pedido Urgente",
      text: `🚨 URGENTE: ${recipientName}, precisamos de sua ajuda! O Hospital precisa de sangue tipo O+ com urgência. Você pode doar hoje? Responda SIM para confirmar.`
    },
    {
      title: "Lembrete de Doação",
      text: `⏰ Olá ${recipientName}! Lembrete: você tem uma doação agendada para amanhã. Lembre-se de se alimentar bem e beber bastante água. Até lá! 🩸`
    },
    {
      title: "Agradecimento",
      text: `❤️ ${recipientName}, sua doação foi registrada com sucesso! Obrigado por salvar vidas. Você é um herói! Sua próxima doação pode ser feita em 90 dias.`
    },
    {
      title: "Nova Campanha",
      text: `📢 Nova campanha: "Doar é Amar"! Participe de 15 a 30 de Janeiro no Centro de Doação. Traga um amigo e ganhe pontos extras! Interessado?`
    }
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5 text-green-500" />
              WhatsApp Business
            </CardTitle>
            <CardDescription>Simulação de mensagens (integração pendente)</CardDescription>
          </div>
          <Badge variant="outline" className="border-yellow-500 text-yellow-600">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Simulação
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Phone Input */}
        <div className="space-y-2">
          <Label htmlFor="phone" className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Número de Telefone
          </Label>
          <Input
            id="phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+244 9XX XXX XXX"
          />
        </div>

        {/* Chat Preview */}
        <div className="rounded-lg border bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCI+CjxyZWN0IHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCIgZmlsbD0iI2VjZTVkZCIvPgo8cGF0aCBkPSJNMzYgMzRjLTIuMjEgMC00LTEuNzktNC00czEuNzktNCA0LTQgNCAxLjc5IDQgNC0xLjc5IDQtNCA0em0tMTIgMGMtMi4yMSAwLTQtMS43OS00LTRzMS43OS00IDQtNCA0IDEuNzkgNCA0LTEuNzkgNC00IDR6IiBmaWxsPSIjZDVjZWM2IiBmaWxsLW9wYWNpdHk9IjAuNSIvPgo8L3N2Zz4=')] bg-[length:120px_120px] p-3 min-h-[200px] max-h-[300px] overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
              <Clock className="h-4 w-4 mr-2" />
              Envie uma mensagem de teste
            </div>
          ) : (
            <div className="space-y-2">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.isOutgoing ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-2 px-3 ${
                      msg.isOutgoing
                        ? "bg-green-100 dark:bg-green-900/50"
                        : "bg-white dark:bg-card"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                    <div className="flex items-center justify-end gap-1 mt-1">
                      <span className="text-[10px] text-muted-foreground">{msg.time}</span>
                      {msg.isOutgoing && getStatusIcon(msg.status)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Template Messages */}
        <div className="space-y-2">
          <Label className="text-sm text-muted-foreground">Templates Rápidos</Label>
          <div className="flex flex-wrap gap-2">
            {templateMessages.map((template) => (
              <Button
                key={template.title}
                variant="outline"
                size="sm"
                onClick={() => setMessage(template.text)}
                className="text-xs"
              >
                {template.title}
              </Button>
            ))}
          </div>
        </div>

        {/* Message Input */}
        <div className="space-y-2">
          <Textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Digite sua mensagem..."
            rows={3}
          />
          <Button 
            onClick={handleSendSimulation} 
            disabled={isSending || !message.trim()}
            className="w-full bg-green-600 hover:bg-green-700"
          >
            {isSending ? (
              <>Enviando...</>
            ) : (
              <>
                <Send className="h-4 w-4 mr-2" />
                Enviar Simulação
              </>
            )}
          </Button>
        </div>

        {/* Info Banner */}
        <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground">
          <p className="font-medium mb-1">ℹ️ Sobre a Integração</p>
          <p>
            Para enviar mensagens reais via WhatsApp, é necessário configurar a 
            <strong> WhatsApp Business API</strong> através do Meta Business Suite. 
            Esta funcionalidade simula o comportamento esperado.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
