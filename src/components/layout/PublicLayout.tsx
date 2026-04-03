import { Heart, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface PublicLayoutProps {
  children: React.ReactNode;
  showBackToLogin?: boolean;
}

export function PublicLayout({ children, showBackToLogin = true }: PublicLayoutProps) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-primary/10">
      <header className="border-b bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <Heart className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold text-primary">DoaAngola</span>
          </Link>
          
          {showBackToLogin && (
            <Button variant="ghost" asChild>
              <Link to="/auth" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4" />
                Voltar ao Login
              </Link>
            </Button>
          )}
        </div>
      </header>
      
      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
      
      <footer className="border-t bg-background/80 backdrop-blur-sm py-6">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>DoaAngola - Sistema de Gestão de Doação de Sangue</p>
          <p className="mt-1">Salvando vidas através da doação</p>
        </div>
      </footer>
    </div>
  );
}
