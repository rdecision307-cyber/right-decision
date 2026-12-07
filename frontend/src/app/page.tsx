import { LandingExperience } from "../components/LandingExperience";
import { getLandingStats } from "../lib/landingStats";

export default function Home() {
  // Counters and per-hub figures are derived from the benchmark dataset on the server,
  // so they are always true to the data and present in the first HTML.
  return <LandingExperience stats={getLandingStats()} />;
}
