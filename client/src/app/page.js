import Header from './components/Header';
import Banner from './components/Banner';
import HomePage from './components/HomePage';
import Footer from './components/Footer';
import ChatBot from './utils/ChatBot';

export default function Home() {
    return (
        <div>
            <header>
                <Header />
            </header>
            <main>
                <Banner />

                <div className="container mx-auto">
                    <HomePage />
                </div>
            </main>

            <ChatBot />

            <footer>
                <Footer />
            </footer>
        </div>
    );
}
