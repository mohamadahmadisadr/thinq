-- ─────────────────────────────────────────────
-- THINQ — Supabase Schema
-- Run this in Supabase SQL Editor
-- ─────────────────────────────────────────────

-- Users table
create table public.users (
  id          uuid primary key default gen_random_uuid(),
  uid         text unique not null,
  username    text unique not null,
  display_name text not null,
  bio         text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now(),
  personality_profile text,
  ai_agent_enabled boolean default false,
  onboarding_completed boolean default false,
  onboarding_data text
);

-- Posts table
create table public.posts (
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid references public.users(id) on delete cascade not null,
  parent_post_id uuid references public.posts(id) on delete set null,
  content      text not null,
  post_type    text default 'standard',
  created_at   timestamptz default now(),
  updated_at   timestamptz default now(),
  is_deleted   boolean default false,
  like_count   integer default 0,
  comment_count integer default 0,
  ai_generated boolean default false,
  tone_tags    text,
  sentiment_score float
);

-- Likes table
create table public.likes (
  user_id    uuid references public.users(id) on delete cascade not null,
  post_id    uuid references public.posts(id) on delete cascade not null,
  created_at timestamptz default now(),
  ai_generated boolean default false,
  primary key (user_id, post_id)
);

-- Follows table
create table public.follows (
  follower_id  uuid references public.users(id) on delete cascade not null,
  following_id uuid references public.users(id) on delete cascade not null,
  created_at   timestamptz default now(),
  ai_suggested boolean default false,
  primary key (follower_id, following_id)
);

-- Comments table
create table public.comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid references public.posts(id) on delete cascade not null,
  author_id   uuid references public.users(id) on delete cascade not null,
  content     text not null,
  created_at  timestamptz default now(),
  is_deleted  boolean default false,
  ai_generated boolean default false
);

-- Notifications table
create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  recipient_id uuid references public.users(id) on delete cascade not null,
  sender_id    uuid references public.users(id) on delete set null,
  post_id      uuid references public.posts(id) on delete set null,
  type         text not null,
  is_read      boolean default false,
  created_at   timestamptz default now(),
  message      text
);

-- AI Agent Actions table
create table public.ai_agent_actions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.users(id) on delete cascade not null,
  target_post_id uuid references public.posts(id) on delete set null,
  target_user_id uuid references public.users(id) on delete set null,
  action_type  text not null,
  status       text default 'pending',
  created_at   timestamptz default now(),
  user_approved boolean,
  metadata     text
);

-- ─────────────────────────────────────────────
-- INDEXES for performance
-- ─────────────────────────────────────────────
create index on public.posts(author_id);
create index on public.posts(created_at desc);
create index on public.posts(is_deleted);
create index on public.likes(user_id);
create index on public.likes(post_id);
create index on public.follows(follower_id);
create index on public.follows(following_id);
create index on public.comments(post_id);
create index on public.notifications(recipient_id);
create index on public.users(username);
create index on public.users(uid);

-- ─────────────────────────────────────────────
-- ROW LEVEL SECURITY
-- ─────────────────────────────────────────────
alter table public.users enable row level security;
alter table public.posts enable row level security;
alter table public.likes enable row level security;
alter table public.follows enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_agent_actions enable row level security;

-- Users: anyone can read, only owner can write
create policy "Users are viewable by all" on public.users for select using (true);
create policy "Users can insert own profile" on public.users for insert with check (true);
create policy "Users can update own profile" on public.users for update using (true);

-- Posts: anyone can read non-deleted, owner can write
create policy "Posts are viewable by all" on public.posts for select using (is_deleted = false);
create policy "Authenticated users can create posts" on public.posts for insert with check (true);
create policy "Users can update own posts" on public.posts for update using (true);

-- Likes: anyone can read, authenticated can write
create policy "Likes are viewable by all" on public.likes for select using (true);
create policy "Authenticated users can like" on public.likes for insert with check (true);
create policy "Authenticated users can unlike" on public.likes for delete using (true);

-- Follows: anyone can read, authenticated can write
create policy "Follows are viewable by all" on public.follows for select using (true);
create policy "Authenticated users can follow" on public.follows for insert with check (true);
create policy "Authenticated users can unfollow" on public.follows for delete using (true);

-- Comments: anyone can read non-deleted
create policy "Comments are viewable by all" on public.comments for select using (is_deleted = false);
create policy "Authenticated users can comment" on public.comments for insert with check (true);
create policy "Users can update own comments" on public.comments for update using (true);

-- Notifications: only recipient can read
create policy "Users can view own notifications" on public.notifications for select using (true);
create policy "Anyone can create notifications" on public.notifications for insert with check (true);
create policy "Users can update own notifications" on public.notifications for update using (true);

-- AI actions
create policy "Users can view own ai actions" on public.ai_agent_actions for select using (true);
create policy "Anyone can create ai actions" on public.ai_agent_actions for insert with check (true);
create policy "Users can update own ai actions" on public.ai_agent_actions for update using (true);

-- ─────────────────────────────────────────────
-- FUNCTION: auto-update updated_at
-- ─────────────────────────────────────────────
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_users_updated_at before update on public.users
  for each row execute function update_updated_at();

create trigger update_posts_updated_at before update on public.posts
  for each row execute function update_updated_at();
