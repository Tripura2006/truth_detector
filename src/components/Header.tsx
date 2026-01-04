import { Newspaper, ShieldCheck, Zap, Globe } from "lucide-react";

export const Header = () => {
  return (
    <header className="w-full text-center py-16 animate-fade-in relative">
      {/* Decorative elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-primary/8 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-20 right-1/4 w-72 h-72 bg-accent/6 rounded-full blur-3xl pointer-events-none" />
      
      <div className="relative z-10">
        {/* Title */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6 text-foreground">
          RealNews.AI
        </h1>
        
        {/* Tagline */}
        <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto leading-relaxed mb-10 px-4">
          AI-powered news verification that detects misinformation across 
          <span className="text-primary font-semibold"> 10+ languages</span> in real-time
        </p>

        {/* Stats row */}
        <div className="flex items-center justify-center gap-4 md:gap-6 flex-wrap px-4">
          <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-card border border-border shadow-sm">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <span className="text-sm text-muted-foreground">
              <span className="text-foreground font-semibold">4-Pass</span> Verification
            </span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-card border border-border shadow-sm">
            <Globe className="w-5 h-5 text-accent" />
            <span className="text-sm text-muted-foreground">
              <span className="text-foreground font-semibold">Multi-Source</span> Analysis
            </span>
          </div>
          <div className="flex items-center gap-3 px-5 py-3 rounded-full bg-card border border-border shadow-sm">
            <Zap className="w-5 h-5 text-warning" />
            <span className="text-sm text-muted-foreground">
              <span className="text-foreground font-semibold">Instant</span> Results
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
