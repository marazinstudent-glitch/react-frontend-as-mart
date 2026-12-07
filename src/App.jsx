import { useEffect, useState } from "react";
import "./App.css";
import Products from "./components/Products.jsx";

const CATEGORIES = ["All", "Phones", "Accessories"];
const lkr = (n) => "Rs. " + n.toLocaleString("en-LK");

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem("cart"));
    if (!Array.isArray(savedCart)) return [];
    return savedCart.filter(
      (item) =>
        item &&
        typeof item.documentId === "string" &&
        Number.isInteger(item.qty) &&
        item.qty > 0
    );
  } catch (error) {
    console.error("Could not load the saved cart from local storage.", error);
    return [];
  }
}

export default function App() {
  const [category, setCategory] = useState("Phones");
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState(loadCart);
  const [productCount, setProductCount] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [step, setStep] = useState("cart");
  const [form, setForm] = useState({ name: "", phone: "", address: "" });
  const [errors, setErrors] = useState({});
  const [orderNo, setOrderNo] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem("cart", JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save the cart to local storage.", error);
    }
  }, [cart]);

  const lines = cart;
  const count = lines.reduce((sum, item) => sum + item.qty, 0);
  const total = lines.reduce((sum, line) => sum + line.price * line.qty, 0);

  const add = (product) =>
    setCart((items) =>
      items.some((item) => item.documentId === product.documentId)
        ? items.map((item) =>
            item.documentId === product.documentId ? { ...item, qty: item.qty + 1 } : item
          )
        : [...items, { ...product, qty: 1 }]
    );

  const change = (documentId, delta) =>
    setCart((items) =>
      items.map((item) =>
        item.documentId === documentId ? { ...item, qty: item.qty + delta } : item
      )
        .filter((item) => item.qty > 0)
    );

  const remove = (documentId) =>
    setCart((items) => items.filter((item) => item.documentId !== documentId));

  const closeCart = () => {
    setCartOpen(false);
    if (step === "done") setStep("cart");
  };

  const placeOrder = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = "Enter your name";
    if (!/^0\d{9}$/.test(form.phone.trim())) nextErrors.phone = "Enter a 10-digit number, like 0771234567";
    if (form.address.trim().length < 8) nextErrors.address = "Enter your full delivery address";
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setOrderNo("MS" + Date.now().toString().slice(-6));
    setCart([]);
    setStep("done");
  };

  return (
    <div className="shop">
      <header className="topbar">
        <div className="brand-wrap" aria-label="AS Mart home">
          <span className="brand-mark" aria-hidden="true">AS</span>
          <div>
            <h1 className="brand">AS Mart</h1>
            <p className="brand-sub">Your everyday tech store</p>
          </div>
        </div>
        <div className="search-wrap">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="10.8" cy="10.8" r="6.8" stroke="currentColor" strokeWidth="1.8" />
            <path d="m16 16 4.2 4.2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          <input
            className="search"
            type="search"
            placeholder="Search phones and accessories"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search products"
          />
        </div>
        <button className="cart-btn" onClick={() => { setStep("cart"); setCartOpen(true); }}>
          <svg className="cart-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L21 9H6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="10" cy="20" r="1.2" fill="currentColor" />
            <circle cx="18" cy="20" r="1.2" fill="currentColor" />
          </svg>
          <span>Cart</span>
          <span className="badge" aria-label={`${count} items in cart`}>{count}</span>
        </button>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Good tech. Better everyday.</p>
            <h2>Your next phone is right here.</h2>
            <p>Find your new favourite, from everyday essentials to the latest upgrades. Delivered right to your door.</p>
            <button className="hero-cta" onClick={() => document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })}>
              Explore the collection <span aria-hidden="true">→</span>
            </button>
          </div>
          <img className="hero-product" src="/images/iphone-18-pro-max.png" alt="Apple iPhone 18 Pro Max" />
        </section>

        <section className="benefits" aria-label="Shopping benefits">
          <div className="benefit">
            <span className="benefit-icon" aria-hidden="true">✓</span>
            <span><strong>Genuine products</strong><small>Quality you can trust</small></span>
          </div>
          <div className="benefit">
            <span className="benefit-icon" aria-hidden="true">↗</span>
            <span><strong>Islandwide delivery</strong><small>Right to your doorstep</small></span>
          </div>
          <div className="benefit">
            <span className="benefit-icon" aria-hidden="true">₨</span>
            <span><strong>Cash on delivery</strong><small>Pay when it arrives</small></span>
          </div>
        </section>

        <section id="catalog" aria-labelledby="catalog-title">
          <div className="catalog-head">
            <div>
              <p className="catalog-kicker">The good stuff</p>
              <h2 id="catalog-title">Shop our collection</h2>
              <p className="result-count">{productCount} products to explore</p>
            </div>
          </div>

          <nav className="filters" aria-label="Categories">
            {CATEGORIES.map((item) => (
              <button
                key={item}
                className={item === category ? "chip active" : "chip"}
                onClick={() => setCategory(item)}
                aria-pressed={item === category}
              >
                {item === "All" ? "Everything" : item}
              </button>
            ))}
          </nav>

          <Products
            category={category}
            query={query}
            onAdd={add}
            onCountChange={setProductCount}
          />
        </section>
      </main>

      {cartOpen && <div className="overlay" onClick={closeCart} />}
      <aside className={cartOpen ? "drawer open" : "drawer"} aria-hidden={!cartOpen}>
        <div className="drawer-head">
          <h2>{step === "checkout" ? "Checkout" : step === "done" ? "Order placed" : "Your cart"}</h2>
          <button className="close" onClick={closeCart} aria-label="Close cart">×</button>
        </div>

        {step === "cart" && (
          <>
            {lines.length === 0 ? (
              <p className="empty">Your cart is empty. Add a phone or accessory to get started.</p>
            ) : (
              <ul className="lines">
                {lines.map((line) => (
                  <li key={line.documentId}>
                    <div>
                      <h4>{line.name}</h4>
                      <p>{lkr(line.price)}</p>
                    </div>
                    <div className="qty">
                      <button onClick={() => change(line.documentId, -1)} aria-label={`Decrease ${line.name}`}>−</button>
                      <span>{line.qty}</span>
                      <button onClick={() => change(line.documentId, 1)} aria-label={`Increase ${line.name}`}>+</button>
                    </div>
                    <button className="link" onClick={() => remove(line.documentId)}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
            <div className="drawer-foot">
              <div className="total"><span>Total</span><strong>{lkr(total)}</strong></div>
              <button className="primary" disabled={!lines.length} onClick={() => setStep("checkout")}>
                Continue to checkout
              </button>
            </div>
          </>
        )}

        {step === "checkout" && (
          <form className="checkout" onSubmit={placeOrder} noValidate>
            {[
              ["name", "Full name", "text"],
              ["phone", "Phone number", "tel"],
              ["address", "Delivery address", "text"],
            ].map(([key, label, type]) => (
              <label key={key}>
                {label}
                <input
                  type={type}
                  value={form[key]}
                  onChange={(event) => {
                    setForm({ ...form, [key]: event.target.value });
                    setErrors({ ...errors, [key]: "" });
                  }}
                  aria-invalid={Boolean(errors[key])}
                />
                {errors[key] && <small>{errors[key]}</small>}
              </label>
            ))}
            <div className="total"><span>Pay on delivery</span><strong>{lkr(total)}</strong></div>
            <button className="primary" type="submit">Place order</button>
            <button type="button" className="link" onClick={() => setStep("cart")}>Back to cart</button>
          </form>
        )}

        {step === "done" && (
          <div className="done">
            <p>Thank you, {form.name.split(" ")[0]}. Your order number is</p>
            <strong className="order-no">{orderNo}</strong>
            <p>We will call {form.phone} to confirm delivery.</p>
            <button className="primary" onClick={closeCart}>Continue shopping</button>
          </div>
        )}
      </aside>
    </div>
  );
}
