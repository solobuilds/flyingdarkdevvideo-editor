"use client";

export function AiProcessingIndicator() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1">
        <div
          className="h-2 w-2 rounded-full bg-muted-foreground"
          style={{
            animation: "bounce 1.4s infinite",
            animationDelay: "0s",
          }}
        />
        <div
          className="h-2 w-2 rounded-full bg-muted-foreground"
          style={{
            animation: "bounce 1.4s infinite",
            animationDelay: "0.2s",
          }}
        />
        <div
          className="h-2 w-2 rounded-full bg-muted-foreground"
          style={{
            animation: "bounce 1.4s infinite",
            animationDelay: "0.4s",
          }}
        />
      </div>
      <span className="text-sm text-muted-foreground">Processing...</span>
      <style>{`
        @keyframes bounce {
          0%, 80%, 100% {
            opacity: 0.5;
            transform: translateY(0);
          }
          40% {
            opacity: 1;
            transform: translateY(-4px);
          }
        }
      `}</style>
    </div>
  );
}
