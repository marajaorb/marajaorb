"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

interface NodeQuickCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  onSubmit: (title: string) => Promise<void>;
}

export function NodeQuickCreateDialog({ open, onOpenChange, onSubmit, title = "Novo bloco" }: NodeQuickCreateDialogProps) {
  const [value, setValue] = useState("");

  return (
    <Dialog
      onOpenChange={onOpenChange}
      open={open}
      title={title}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)} variant="ghost">
            Cancelar
          </Button>
          <Button
            onClick={async () => {
              if (!value.trim()) return;
              await onSubmit(value.trim());
              setValue("");
              onOpenChange(false);
            }}
          >
            Criar
          </Button>
        </>
      }
    >
      <Input
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={async (event) => {
          if (event.key === "Enter" && value.trim()) {
            await onSubmit(value.trim());
            setValue("");
            onOpenChange(false);
          }
        }}
        placeholder="Digite o titulo"
        value={value}
      />
    </Dialog>
  );
}
