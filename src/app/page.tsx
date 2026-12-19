import Link from "next/link";
import { Desktop } from "@/components/os/Desktop";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { services } from "@/data/services";
import { getPublicAboutData } from "@/lib/server/public-about";

export default function Home() {
  const aboutData = getPublicAboutData();

  const crawlerSummary = (
    <main className="sr-only" aria-label="Nafij Islam Portfolio Overview">
      <h1>
        {profile.name} — {aboutData.intro.title}
      </h1>
      <p>
        {profile.availabilityLabel}. Based in {profile.location}.
      </p>
      <p>{aboutData.intro.shortIntro}</p>

      <nav aria-label="Portfolio sections">
        <Link href="/about">About Nafij Islam</Link>
        <Link href="/projects">Featured Projects</Link>
        <Link href="/contact">Contact &amp; Hire</Link>
        <a href={profile.resumeUrl}>Download Resume PDF</a>
      </nav>

      <section aria-label="Services offered">
        <h2>Services</h2>
        <ul>
          {services.map((service) => (
            <li key={service.id}>
              <h3>{service.title}</h3>
              <p>{service.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Portfolio projects">
        <h2>Projects</h2>
        <ul>
          {projects.map((project) => (
            <li key={project.id}>
              <h3>{project.title}</h3>
              <p>
                {project.category}: {project.description} {project.result}
              </p>
              {project.liveUrl && project.liveUrl !== "#" ? (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {project.title} Live Website
                </a>
              ) : (
                <Link href="/projects">View {project.title} Case Study</Link>
              )}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );

  return <Desktop aboutData={aboutData} crawlerSummary={crawlerSummary} />;
}
