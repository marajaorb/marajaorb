"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ProgressChartProps {
  data: { project: string; progress: number }[];
}

export function ProgressChart({ data }: ProgressChartProps) {
  return (
    <Card className="h-[320px] p-4">
      <CardHeader className="mb-4 px-0">
        <div>
          <CardTitle>Progresso Geral</CardTitle>
          <CardDescription>Visao rapida da evolucao dos projetos ativos.</CardDescription>
        </div>
      </CardHeader>

      <ResponsiveContainer height={240} width="100%">
        <AreaChart data={data} margin={{ left: -20, right: 8, top: 10, bottom: 0 }}>
          <defs>
            <linearGradient id="progressColor" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#0f766e" stopOpacity={0.55} />
              <stop offset="95%" stopColor="#0f766e" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
          <XAxis dataKey="project" tick={{ fontSize: 12 }} tickLine={false} />
          <YAxis domain={[0, 100]} tickFormatter={(value) => `${value}%`} tickLine={false} />
          <Tooltip formatter={(value) => `${value}%`} />
          <Area
            dataKey="progress"
            fill="url(#progressColor)"
            stroke="#0f766e"
            strokeWidth={2}
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
    </Card>
  );
}
