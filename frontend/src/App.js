import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import Footer from './Components/Footer/Footer';
import Navbar from './Components/Navbar/Navbar';
import { jumpToTop, useSmoothScroll } from './motion';
import { ShopProvider } from './Context/ShopContext';
import Account from './Pages/Account';
import Admin from './Pages/Admin';
import Cart from './Pages/Cart';
import Checkout from './Pages/Checkout';
import Contact from './Pages/Contact';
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

function App() {
  useSmoothScroll();

  return (
    <ShopProvider>
      <BrowserRouter>
        <ScrollToTop />
        <a className="skip-link" href="#main">Skip to content</a>
        <Navbar />
        <main id="main" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Shop />} />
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
            <Route path="/admin" element={<Admin />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
      </BrowserRouter>
    </ShopProvider>
  );
}

export default App;
