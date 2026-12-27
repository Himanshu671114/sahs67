-- ============================================================================
-- SAHS 6-7 Fresh Start Reset Script
-- Run this in Supabase Dashboard -> SQL Editor to clear all chat messages,
-- reactions, memberships, and user profiles while preserving the SAHS 6-7 room.
-- ============================================================================

delete from public.message_reactions;
delete from public.messages;
delete from public.room_members;
delete from public.profile_secrets;
delete from public.profiles;
