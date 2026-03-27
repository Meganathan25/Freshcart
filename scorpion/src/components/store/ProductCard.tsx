// src/components/store/ProductCard.tsx
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Minus, ShoppingCart } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { cn } from "@/lib/utils";

interface ProductCardProps {
  id: number; // ✅ number (same as DB and CartItem.id)
  name: string;
  price: number | null | undefined;
  salePrice?: number | null;

  image?: string | null;
  imageUrl?: string | null;

  unit?: string | null;
  packSize?: number | null;
  isFeatured?: boolean;
  className?: string;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
});

function safeNumber(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function ProductCard(props: ProductCardProps) {
  const {
    id,
    name,
    price,
    salePrice,
    image,
    imageUrl,
    unit,
    packSize,
    isFeatured,
    className,
  } = props;

  const { items, addItem, updateQuantity } = useCart();

  const cartItem = useMemo(
    () => items.find((item) => item.id === id),
    [items, id]
  );

  const qty = cartItem?.quantity ?? 0;

  // input state (allows typing)
  const [qtyInput, setQtyInput] = useState<string>(qty ? String(qty) : "1");

  useEffect(() => {
    setQtyInput(qty ? String(qty) : "1");
  }, [qty]);

  const resolvedImage =
    (typeof image === "string" && image.trim().length > 0 ? image : null) ??
    (typeof imageUrl === "string" && imageUrl.trim().length > 0
      ? imageUrl
      : null);

  const basePrice = safeNumber(price);
  const discountPrice = safeNumber(salePrice);
  const displayPrice = discountPrice ?? basePrice;

  const hasDiscount =
    discountPrice !== null &&
    basePrice !== null &&
    discountPrice < basePrice;

  const normalizedPackSize = safeNumber(packSize);

  const handleAddToCart = () => {
    if (displayPrice === null) return;
    addItem(
      {
        id,
        name,
        price: displayPrice,
        image: resolvedImage, // ✅ correct field name
      },
      1
    );
  };

  const commitTypedQty = () => {
    const raw = qtyInput.trim();
    if (raw === "") {
      setQtyInput(qty ? String(qty) : "1");
      return;
    }

    const n = parseInt(raw, 10);
    if (Number.isNaN(n)) {
      setQtyInput(qty ? String(qty) : "1");
      return;
    }

    if (qty === 0) {
      // if not in cart yet, typed quantity should add it
      if (displayPrice === null) return;
      addItem({ id, name, price: displayPrice, image: resolvedImage }, Math.max(1, n));
    } else {
      updateQuantity(id, n); // 0 removes item
    }
  };

  return (
    <Card
      className={cn(
        "overflow-hidden group bg-[#020617] border border-amber-500/60 shadow-[0_12px_30px_rgba(0,0,0,0.8)]",
        className
      )}
    >
      <div className="relative aspect-square bg-black">
        {resolvedImage ? (
          <img
            src={resolvedImage}
            alt={name}
            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <ShoppingCart className="h-12 w-12 text-muted-foreground/30" />
          </div>
        )}

        {isFeatured && (
          <Badge className="absolute top-2 left-2 bg-secondary text-secondary-foreground">
            Featured
          </Badge>
        )}

        {hasDiscount && (
          <Badge className="absolute top-2 right-2 bg-destructive">Sale</Badge>
        )}
      </div>

      <div className="p-4">
        <h3 className="font-bold text-amber-300 tracking-wide line-clamp-2 mb-1">
          {name}
        </h3>

        <div className="flex flex-nowrap items-center gap-1 mb-3">
          <span className="text-base font-bold text-green-400">
            {displayPrice !== null
              ? inrFormatter.format(displayPrice)
              : "Price not available"}
          </span>

          {hasDiscount && basePrice !== null && (
            <span className="text-xs text-red-400 line-through">
              {inrFormatter.format(basePrice)}
            </span>
          )}

          {unit && unit !== "pack" && (
            <span className="text-xs font-medium text-red-200">/{unit}</span>
          )}

          {unit === "pack" && normalizedPackSize !== null && (
            <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 shadow-[0_0_8px_rgba(0,0,0,0.6)]">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-[8px] font-bold text-amber-700">
                {normalizedPackSize}
              </span>
              <span className="text-[8px] font-semibold tracking-wide text-white uppercase">
                pieces per pack
              </span>
            </div>
          )}
        </div>

        {qty > 0 ? (
          <div className="flex items-center justify-between bg-black/40 rounded-lg p-1 gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/10"
              onClick={() => updateQuantity(id, qty - 1)}
            >
              <Minus className="h-4 w-4" />
            </Button>

            <input
              className="w-16 h-8 rounded bg-black/60 text-white text-center outline-none border border-white/10 focus:border-white/30"
              value={qtyInput}
              inputMode="numeric"
              onChange={(e) => setQtyInput(e.target.value.replace(/[^\d]/g, ""))}
              onBlur={commitTypedQty}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitTypedQty();
              }}
            />

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-white hover:bg-white/10"
              onClick={() => updateQuantity(id, qty + 1)}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <Button
            className="w-full"
            onClick={handleAddToCart}
            disabled={displayPrice === null}
          >
            <Plus className="mr-2 h-4 w-4" />
            Add to Cart
          </Button>
        )}
      </div>
    </Card>
  );
}