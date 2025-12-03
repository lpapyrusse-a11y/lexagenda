import React from "react";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-neutral-300 h-[44px] flex items-center justify-center px-4">
      <div className="text-xs text-neutral-600">&copy; {new Date().getFullYear()} LexAgenda · v0.1.0</div>
    </footer>
  );
}