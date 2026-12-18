import { Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { apiRequest } from "../../services/api";
import ScoopCustomizer from "./ScoopCustomizer";
import ScoopPriceSummary from "./ScoopPriceSummary";
import type { ScoopConfiguration } from "./scoopTypes";

const FALLBACK_SCOOP_IMAGE = "/images/Scoop-Board.png";

function Scoops() {
  const [selectedScoops, setSelectedScoops] = useState<number | "">("");
  const [scoopImageUrl, setScoopImageUrl] = useState(
    FALLBACK_SCOOP_IMAGE,
  );
  const { addToCart } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    apiRequest<{
      imageUrl: string | null;
    }>("/scoop/config")
      .then((config) => {
        if (config.imageUrl) {
          setScoopImageUrl(config.imageUrl);
        }
      })
      .catch((error) => {
        console.error("Could not load Scoop image:", error);
      });
  }, []);

  const handleConfigurationReady = async (
    configuration: ScoopConfiguration,
  ) => {
    try {
      await addToCart({
        scoopConfiguration: configuration,
      });
      navigate("/cart");
    } catch (err) {
      console.error("Could not add scoop to cart:", err);
    }
  };

  return (
    <main className="scoops-page">
      <section className="scoops-intro container">
        <div className="scoops-intro-copy">
          <p className="eyebrow">
            <Sparkles size={14} /> Collection 01 · Made for surprises
          </p>

          <h1>
            Build Your <em>Pretty</em> Scoop
          </h1>

          <p>
            Choose your preferences and we’ll create a scoop filled with pretty
            little surprises.
          </p>
        </div>

        <div className="scoops-intro-art">
          <img
            src="/images/hero-banners/scoops-banner-hero.webp"
            alt="Pretty Things Scoops"
            className="scoops-banner-image"
          />
        </div>
      </section>
      <section className="scoop-builder container">
        <div className="scoop-builder-visual">
          <div className="scoop-visual-card">
            <img
              src={scoopImageUrl}
              alt="Pretty Things Scoop Board"
              className="scoop-board-image"
              onError={() => setScoopImageUrl(FALLBACK_SCOOP_IMAGE)}
            />
          </div>

          <div className="scoop-visual-caption">
            <span>01</span>
            <p>
              Every scoop is thoughtfully packed with cute, useful, and
              unexpected little treasures.
            </p>
          </div>
        </div>
        <div className="scoop-builder-panel">
          <ScoopCustomizer
            onScoopCountChange={setSelectedScoops}
            onConfigurationReady={handleConfigurationReady}
          />
          <ScoopPriceSummary numberOfScoops={selectedScoops} />
        </div>
      </section>
    </main>
  );
}

export default Scoops;
