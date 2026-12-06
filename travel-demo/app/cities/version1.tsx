import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

type SearchParams = {
  scale?: string;
  season?: string;
};

export default async function CitiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const supabase = await createClient();
  const params = await searchParams;
  const scaleFilter = params.scale ?? "全部";
  const seasonFilter = params.season ?? "全部";

  const { data: cities, error } = await supabase.from("cities").select("*");

  if (error) return <p className="p-6 text-red-600">读取失败: {error.message}</p>;

  const { data: bookmarks } = await supabase
    .from("bookmarks")
    .select("city_id");

  const bookmarkCounts = new Map<string, number>();
  for (const bookmark of bookmarks ?? []) {
    if (!bookmark.city_id) continue;
    const id = String(bookmark.city_id);
    bookmarkCounts.set(id, (bookmarkCounts.get(id) ?? 0) + 1);
  }

  const allCities = (cities ?? []).map((city: Record<string, unknown>) => {
    const id = String(city.id ?? city.city_id ?? "");
    const scale = city.trip_scale ?? city.travel_scale ?? city.scale ?? "";
    const seasons = Array.isArray(city.best_seasons)
      ? city.best_seasons
      : [];

    return {
      id,
      name: String(city.name ?? city.city_name ?? "未命名城市"),
      country: String(city.country ?? city.country_name ?? "未知国家"),
      status: String(city.status ?? "未设置"),
      priority: String(city.priority ?? "未设置"),
      scale: String(scale || "未设置"),
      seasons,
      bookmarkCount:
        bookmarkCounts.get(id) ??
        (Array.isArray(city.bookmarks)
          ? city.bookmarks.length
          : 0),
    };
  });

  const filteredCities = allCities.filter((city) => {
    const scaleText = city.scale.toLowerCase();
    const matchesScale =
      scaleFilter === "全部" ||
      (scaleFilter === "长假" && /长假|long.{0,5}holiday|longvacation|long/.test(scaleText)) ||
      (scaleFilter === "周末" && /周末|weekend|short/.test(scaleText));

    const normalizedSeasons = city.seasons.map((season) =>
      String(season).toLowerCase(),
    );

    const matchesSeason =
      seasonFilter === "全部" ||
      (seasonFilter === "全年" &&
        (normalizedSeasons.some((season) => /全年|all|year/.test(season)) ||
          normalizedSeasons.length >= 4)) ||
      (seasonFilter === "春" && normalizedSeasons.some((season) => /春|spring/.test(season))) ||
      (seasonFilter === "夏" && normalizedSeasons.some((season) => /夏|summer/.test(season))) ||
      (seasonFilter === "秋" && normalizedSeasons.some((season) => /秋|fall|autumn/.test(season))) ||
      (seasonFilter === "冬" && normalizedSeasons.some((season) => /冬|winter/.test(season)));

    return matchesScale && matchesSeason;
  });

  const scaleOptions = ["全部", "长假", "周末"];
  const seasonOptions = ["全部", "春", "夏", "秋", "冬", "全年"];

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-6 text-2xl font-bold">城市列表</h1>

        <div className="mb-6 flex flex-col gap-4 rounded-lg border bg-white p-4 md:flex-row">
          <div>
            <p className="mb-2 text-sm font-medium text-gray-600">出行尺度</p>
            <div className="flex flex-wrap gap-2">
              {scaleOptions.map((option) => (
                <Link
                  key={option}
                  href={`?scale=${encodeURIComponent(option)}&season=${encodeURIComponent(seasonFilter)}`}
                  className={`rounded border px-3 py-1.5 text-sm ${
                    scaleFilter === option
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "bg-white text-gray-700"
                  }`}
                >
                  {option}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-gray-600">季节</p>
            <div className="flex flex-wrap gap-2">
              {seasonOptions.map((option) => (
                <Link
                  key={option}
                  href={`?scale=${encodeURIComponent(scaleFilter)}&season=${encodeURIComponent(option)}`}
                  className={`rounded border px-3 py-1.5 text-sm ${
                    seasonFilter === option
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "bg-white text-gray-700"
                  }`}
                >
                  {option}
                </Link>
              ))}
            </div>
          </div>
        </div>

        {filteredCities.length === 0 ? (
          <p className="rounded-lg border bg-white p-8 text-center text-gray-500">
            没有符合筛选条件的城市
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCities.map((city) => (
              <article key={city.id} className="rounded-lg border bg-white p-5">
                <div className="mb-3 flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold">{city.name}</h2>
                    <p className="text-sm text-gray-500">{city.country}</p>
                  </div>
                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs">
                    {city.status}
                  </span>
                </div>

                <div className="mb-4 flex items-center justify-between text-sm">
                  <span className="text-gray-600">优先级：{city.priority}</span>
                  <span className="text-gray-600">种草：{city.bookmarkCount}</span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {city.seasons.length > 0 ? (
                    city.seasons.map((season, index) => (
                      <span
                        key={`${city.id}-${String(season)}-${index}`}
                        className="rounded bg-blue-50 px-2 py-1 text-xs text-blue-700"
                      >
                        {String(season)}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-gray-400">暂无季节标签</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
