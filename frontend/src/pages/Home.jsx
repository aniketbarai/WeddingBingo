import AboutHorizontal from "../components/AboutHorizontal"
import AboutSection from "../components/AboutSection"
import Footer from "../components/Footer"
import HomePortfolio from "../components/HomePortfolio"
import FaqSection from "../components/FaqSection"
import HeroBanner from "../components/HeroBanner"
import TestimonialSection from "../components/TestimonialSection"
import ContactPage from "./ContactPage"
import LandingPage from "./LandingPage"
import Wedding from "../components/Wedding"
import CinematicScrollDirector from "../components/CinematicScrollDirector.jsx"
import { usePageSeo } from "../seo/useSeo"

const Home = () => {
    // Re-assert the homepage metadata when a visitor navigates back from
    // another route (the static index.html already carries it on first load).
    usePageSeo("/")

    return (
        <div className='min-h-screen w-full bg-[#0F0F0F]'>
            <CinematicScrollDirector />
            <main data-cinematic-root>
                <LandingPage />
                <HomePortfolio />
                <AboutHorizontal />
                <AboutSection />
                <Wedding />
                <HeroBanner />
                <TestimonialSection />
                <FaqSection />
                <ContactPage />
            </main>
            <Footer />
        </div>
    )
}

export default Home
