"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ModeToggle({
  className,
  contentClassName,
}: {
  className?: string;
  contentClassName?: string;
} = {}) {
  const [mounted, setMounted] = useState(false);
  const { t } = useTranslation("settings");
  const { setTheme } = useTheme();

  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("theme.toggle")}
        disabled
        data-tour="nav-theme-trigger"
        className={className}
      >
        <Sun className="size-5" />
        <span className="sr-only">{t("theme.toggle")}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("theme.toggle")}
          data-tour="nav-theme-trigger"
          className={className}
        >
          <Sun className="size-5 scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <Moon className="absolute size-5 scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          <span className="sr-only">{t("theme.toggle")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className={cn(contentClassName ?? "z-[70]")}
      >
        <DropdownMenuItem
          data-tour="nav-theme-light"
          onClick={() => setTheme("light")}
        >
          <Sun className="size-4" />
          {t("theme.light")}
        </DropdownMenuItem>
        <DropdownMenuItem
          data-tour="nav-theme-dark"
          onClick={() => setTheme("dark")}
        >
          <Moon className="size-4" />
          {t("theme.dark")}
        </DropdownMenuItem>
        <DropdownMenuItem
          data-tour="nav-theme-system"
          onClick={() => setTheme("system")}
        >
          <Monitor className="size-4" />
          {t("theme.system")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
