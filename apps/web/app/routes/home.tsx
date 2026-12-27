import { APP_NAME } from "@habit-tracker/shared";

export default function Home() {
  return (
    <main className="p-6">
      <title>{APP_NAME}</title>
      <h1 className="text-2xl font-semibold">{APP_NAME}</h1>
    </main>
  );
}
