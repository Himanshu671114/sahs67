import React from 'react';
import { AlertTriangle, Database, Hash } from 'lucide-react';
import { SAHS_CHANNEL_NAME } from '../constants/channel';

interface MissingEnvScreenProps {
  missingVars: string[];
}

export const MissingEnvScreen: React.FC<MissingEnvScreenProps> = ({
  missingVars,
}) => {
  return (
    <div className="min-h-screen w-full bg-[#232428] text-[#F2F3F5] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-xl rounded-2xl bg-[#2B2D31] border border-white/[0.08] shadow-2xl p-6 sm:p-8 animate-fade-slide-up">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5865F2] text-white">
            <Hash className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-[#949BA4]">Backend Configuration Required</p>
            <h1 className="text-xl font-bold text-[#F2F3F5]">
              Connect Supabase for {SAHS_CHANNEL_NAME}
            </h1>
          </div>
        </div>

        <div className="rounded-xl bg-[#1E1F22] border border-[#F0B232]/30 p-4 flex items-start gap-3 mb-5">
          <AlertTriangle className="h-5 w-5 text-[#F0B232] shrink-0 mt-0.5" />
          <div className="text-sm text-[#DBDEE1] space-y-2">
            <p>
              Supabase credentials are not currently present in the frontend
              environment. Add the following environment variables (without
              exposing any secret or <code className="font-mono text-xs">service_role</code> key):
            </p>
            <ul className="space-y-1 font-mono text-xs text-[#F2F3F5]">
              {missingVars.map((envName) => (
                <li
                  key={envName}
                  className="inline-flex items-center gap-2 mr-3 px-2.5 py-1 rounded bg-[#2B2D31] border border-white/[0.06]"
                >
                  {envName}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-xl bg-[#232428] border border-white/[0.06] p-4 flex items-start gap-3 text-xs text-[#949BA4]">
          <Database className="h-4 w-4 text-[#5865F2] shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            Once configured, run the SQL migration in{' '}
            <code className="font-mono text-[#DBDEE1]">
              supabase/migrations/001_sahs_6_7_schema.sql
            </code>{' '}
            inside your Supabase SQL Editor and reload the preview.
          </p>
        </div>
      </div>
    </div>
  );
};
