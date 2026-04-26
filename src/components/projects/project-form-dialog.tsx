"use client";

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { projectSchema, type ProjectInput } from "@/lib/validations/project";
import type { Project } from "@/types/domain";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  initialValues?: Project | null;
  onSubmit: (values: ProjectInput) => Promise<void>;
}

const iconOptions = ["FolderKanban", "Workflow", "ClipboardList", "ShoppingBag", "Wrench", "Database", "Wallet", "Rocket"];
const colorOptions = ["#0f766e", "#0369a1", "#be185d", "#b45309", "#166534", "#4f46e5", "#334155", "#047857"];

export function ProjectFormDialog({ open, onOpenChange, initialValues, onSubmit, loading = false }: ProjectFormDialogProps) {
  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: {
      title: "",
      description: "",
      icon: "FolderKanban",
      color: "#0f766e",
      type: "custom",
      archived: false,
    },
  });

  const watchedIcon = useWatch({ control: form.control, name: "icon" });
  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedColor = useWatch({ control: form.control, name: "color" });

  useEffect(() => {
    if (open) {
      form.reset({
        title: initialValues?.title ?? "",
        description: initialValues?.description ?? "",
        icon: initialValues?.icon ?? "FolderKanban",
        color: initialValues?.color ?? "#0f766e",
        type: initialValues?.type ?? "custom",
        archived: initialValues?.archived ?? false,
      });
    }
  }, [open, initialValues, form]);

  const submit = form.handleSubmit(async (values) => {
    await onSubmit(values);
    onOpenChange(false);
  });

  return (
    <Dialog
      description="Defina nome, descricao e estilo visual do projeto."
      onOpenChange={onOpenChange}
      open={open}
      title={initialValues ? "Editar projeto" : "Novo projeto"}
      footer={
        <>
          <Button onClick={() => onOpenChange(false)} variant="ghost">
            Cancelar
          </Button>
          <Button disabled={loading} onClick={submit}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Salvar
          </Button>
        </>
      }
    >
      <form className="space-y-3" onSubmit={submit}>
        <div>
          <label className="mb-1 block text-sm font-medium">Nome</label>
          <Input {...form.register("title")} placeholder="Checklist do ERP" />
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.title?.message}</p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Descricao</label>
          <Textarea {...form.register("description")} placeholder="Resumo curto do objetivo deste projeto" />
          <p className="mt-1 text-xs text-rose-600">{form.formState.errors.description?.message}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium">Icone</label>
            <Select
              {...form.register("icon")}
              options={iconOptions.map((icon) => ({ label: icon, value: icon }))}
              value={watchedIcon}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Tipo</label>
            <Select
              {...form.register("type")}
              options={[
                { label: "Checklist", value: "checklist" },
                { label: "Rotina", value: "rotina" },
                { label: "Assistencia", value: "assistencia" },
                { label: "Estoque", value: "estoque" },
                { label: "Vendas", value: "vendas" },
                { label: "Financeiro", value: "financeiro" },
                { label: "Sistema", value: "sistema" },
                { label: "Customizado", value: "custom" },
              ]}
              value={watchedType}
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Cor</label>
          <div className="flex flex-wrap gap-2">
            {colorOptions.map((color) => (
              <button
                className={`h-8 w-8 rounded-full border-2 ${watchedColor === color ? "border-slate-900 dark:border-slate-100" : "border-transparent"}`}
                key={color}
                onClick={() => form.setValue("color", color)}
                style={{ backgroundColor: color }}
                type="button"
              />
            ))}
          </div>
        </div>
      </form>
    </Dialog>
  );
}
