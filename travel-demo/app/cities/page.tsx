import { createClient } from "@/lib/supabase/server";

export default async function CitiesPage() {
  const supabase = await createClient();
  const { data: cities, error } = await supabase.from("cities").select();

  if (error) return <p>读取失败: {error.message}</p>;
  return <pre>{JSON.stringify(cities, null, 2)}</pre>;
}
