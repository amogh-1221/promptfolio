create schema if not exists extensions;
create extension if not exists vector with schema extensions;
create schema if not exists promptfolio;
revoke all on schema promptfolio from public, anon, authenticated;
set search_path=promptfolio,extensions,pg_catalog;
create table if not exists prompts (
 id text primary key, original jsonb not null, embedding vector(192) not null,
 lex tsvector not null, category text not null, complexity text not null, quality int not null
);
alter table prompts enable row level security;
create index if not exists by_topic on prompts(category, complexity, quality);
create index if not exists by_lex on prompts using gin(lex);
create index if not exists by_vector on prompts using hnsw(embedding vector_cosine_ops);
create or replace function promptfolio.search(q text,v vector,mode text,cat text,lvl text,minq int)
returns table(id text) language sql stable security invoker set search_path=promptfolio,extensions,pg_catalog as $$
 select p.id from prompts p where (cat='' or p.category=cat) and (lvl='' or p.complexity=lvl) and quality>=minq
 and ((mode<>'semantic' and q<>'' and lex @@ to_tsquery('simple',nullif(q,''))) or (mode<>'keyword' and (embedding <=> v)<0.781))
$$;
revoke all on function promptfolio.search(text,vector,text,text,text,int) from public;
