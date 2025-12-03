"use client";
import React from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const schema = z.object({
  fullName: z.string().min(1, "Nom complet requis").min(2, "Nom trop court (≥ 2 caractères)"),
  email: z.string().min(1, "Email requis").email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis").min(8, "Mot de passe trop court (≥ 8 caractères)").regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).+$/,"Inclure majuscule, minuscule et chiffre"),
  inviteCode: z.string().min(1, "Code d'invitation requis").min(6, "Code d'invitation invalide (≥ 6 caractères)"),
});

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = (data: FormValues) => {
    console.log("Register submit", data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <div className="text-center mb-4">
          <div className="text-xl font-semibold text-primary-700">LexAgenda</div>
          <p className="text-sm text-neutral-600">Créer un compte</p>
        </div>
        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label="Nom complet" placeholder="Ex: Maître Dupont" helperText="≥ 2 caractères" {...register("fullName")} error={errors.fullName?.message} />
          <Input label="Email" type="email" placeholder="vous@cabinet.com" {...register("email")} error={errors.email?.message} />
          <Input label="Mot de passe" type="password" placeholder="••••••••" helperText="≥ 8 caractères, avec majuscule, minuscule et chiffre" {...register("password")} error={errors.password?.message} />
          <Input label="Code d'invitation" placeholder="Requis pour collaborateur" helperText="Obtenez ce code auprès de l'avocat chef." {...register("inviteCode")} error={errors.inviteCode?.message} />
          <Button className="w-full" type="submit" disabled={isSubmitting}>Créer le compte</Button>
        </form>
        <div className="mt-4 text-xs text-neutral-600 text-center">v0.1.0</div>
      </Card>
    </div>
  );
}
