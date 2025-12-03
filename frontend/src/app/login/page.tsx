"use client";
import React from "react";
import Card from "@/components/ui/Card";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

const schema = z.object({
  email: z.string().min(1, "Email requis").email("Email invalide"),
  password: z.string().min(1, "Mot de passe requis").min(8, "Mot de passe trop court (≥ 8 caractères)"),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = (data: FormValues) => {
    console.log("Login submit", data);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-sm">
        <div className="text-center mb-4">
          <div className="text-xl font-semibold text-primary-700">LexAgenda</div>
          <p className="text-sm text-neutral-600">Connexion</p>
        </div>
        <form className="space-y-3" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Input label="Email" type="email" placeholder="vous@cabinet.com" {...register("email")} error={errors.email?.message} />
          <Input label="Mot de passe" type="password" placeholder="••••••••" helperText="Au moins 8 caractères" {...register("password")} error={errors.password?.message} />
          <div className="flex items-center justify-between">
            <a className="text-sm text-accent-500 hover:text-accent-700" href="#">Mot de passe oublié ?</a>
          </div>
          <Button className="w-full" type="submit" disabled={isSubmitting}>Se connecter</Button>
        </form>
        <div className="mt-4 text-xs text-neutral-600 text-center">v0.1.0</div>
      </Card>
    </div>
  );
}
