import { useEffect } from 'react';
import { BrowserRouter, Outlet, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import DemoBar from './Components/DemoBar/DemoBar';
import Footer from './Components/Footer/Footer';
import ShopHelper from './Components/ShopHelper/ShopHelper';
import Navbar from './Components/Navbar/Navbar';
import { jumpToTop, useSmoothScroll } from './motion';
import { ShopProvider } from './Context/ShopContext';
import Account from './Pages/Account';
import Admin from './Pages/Admin';
import Cart from './Pages/Cart';
import Checkout from './Pages/Checkout';
import Contact from './Pages/Contact';
import DemoAdmin from './Pages/DemoAdmin';
import Landing from './Pages/Landing';
import LoginSignup from './Pages/LoginSignup';
import NotFound from './Pages/NotFound';
import Product from './Pages/Product';
import Shop from './Pages/Shop';
import ShopCategory from './Pages/ShopCategory';

// A new page starts at the top. Going back keeps the place you left.
function ScrollToTop() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => {
    if (navigation !== 'POP') jumpToTop();
  }, [pathname, navigation]);
  return null;
}

const Main = () => <main id="main" tabIndex={-1}><Outlet /></main>;

const ShopLayout = () => (
  <>
    <DemoBar />
    <Navbar />
    <Main />
    <Footer />
    <ShopHelper />
  </>
);

function App() {
  useSmoothScroll();

  return (
    <ShopProvider>
      <BrowserRouter>
        <ScrollToTop />
        <a className="skip-link" href="#main">Skip to content</a>
        <Routes>
          <Route element={<Main />}>
            <Route path="/" element={<Landing />} />
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route element={<><DemoBar /><Main /></>}>
            <Route path="/demo/admin" element={<DemoAdmin />} />
          </Route>
          <Route element={<ShopLayout />}>
            <Route path="/demo" element={<Shop />} />
            <Route path="/shop" element={<ShopCategory key="all" />} />
            <Route path="/womens" element={<ShopCategory key="womens" category="womens" />} />
            <Route path="/mens" element={<ShopCategory key="mens" category="mens" />} />
            <Route path="/kids" element={<ShopCategory key="kids" category="kids" />} />
            <Route path="/toys" element={<ShopCategory key="toys" category="toys" />} />
            <Route path="/product/:productId" element={<Product />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/login" element={<LoginSignup />} />
            <Route path="/account" element={<Account />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
        <Analytics />
      </BrowserRouter>
    </ShopProvider>
  );
}

export default App;
