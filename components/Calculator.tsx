import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Drink, FormData, CalculationResult, DrinkCalculation, ProductPrice } from '../types';
import {
  LITERS_PER_PERSON,
  BARREL_CAPACITY,
  DRINK_ICONS,
  MIN_ATTENDEES,
  MAX_ATTENDEES_FOR_CALC,
  PEOPLE_PER_BARREL,
} from '../constants';

type CalculationMode = 'oneTapPerDrink' | 'kit' | 'barrelOnly';

const calculationModeConfig = {
  barrelOnly: {
    title: 'Barril solo',
    text: 'Sin accesorios.',
    tooltip: 'Incluye un barril listo para servir. No incluye canilla ni balde.',
    dynamicText: 'Solo los barriles, sin accesorios.',
  },
  kit: {
    title: 'Kit completo',
    text: 'Todo lo que necesitás.',
    tooltip: 'Incluye barril + canilla + balde + regalos.',
    dynamicText: 'Cada kit incluye barril, canilla, balde y regalos.',
  },
  oneTapPerDrink: {
    title: 'Kit + barriles de recambio',
    text: 'Un solo kit, con barriles extra.',
    tooltip: 'Cada bebida tiene su propia canilla. Se cambian solo los barriles.',
    dynamicText: 'Un kit principal y barriles adicionales con una sola canilla.',
  },
};

const Calculator: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    attendees: MIN_ATTENDEES,
    drinks: [Drink.BEER],
  });
  const [barrelDistribution, setBarrelDistribution] = useState<Record<Drink, number>>({
    [Drink.BEER]: 0,
    [Drink.FERNET]: 0,
    [Drink.GIN]: 0,
  });
  const [attendeesInput, setAttendeesInput] = useState<string>(MIN_ATTENDEES.toString());
  const [attendeesError, setAttendeesError] = useState<string | null>(null);
  const [prices, setPrices] = useState<Record<string, ProductPrice> | null>(null);
  const [isLoadingPrices, setIsLoadingPrices] = useState<boolean>(true);
  const [isCopied, setIsCopied] = useState(false);
  const [calculationMode, setCalculationMode] = useState<CalculationMode>('kit');

  const isEventTooLarge = formData.attendees > MAX_ATTENDEES_FOR_CALC;

  useEffect(() => {
    const fetchPrices = async () => {
      try {
        const response = await fetch(
          'https://docs.google.com/spreadsheets/d/e/2PACX-1vRzBXKoYgw1cRrhr4VTIQLEfQ30NrCGlmDIgacvLoUYN_eTnnZ7qMvdxVMNhqHIrg6cwchewxYUesv_/pub?gid=0&single=true&output=csv'
        );
        if (!response.ok) {
          throw new Error('Network response was not ok');
        }
        const csvText = await response.text();
        const lines = csvText.trim().split('\n').slice(1);
        const priceData: Record<string, ProductPrice> = {};
        lines.forEach((line) => {
          const columns = line.split(',');
          if (columns.length >= 4) {
            const product = columns[0].trim();
            const barrelPrice = parseInt(columns[1].trim(), 10) || 0;
            const kitPrice = parseInt(columns[2].trim(), 10) || 0;
            const stock = parseInt(columns[3].trim(), 10) || 0;

            if (product) {
              priceData[product] = { barrelPrice, kitPrice, stock };
            }
          }
        });
        setPrices(priceData);
      } catch (error) {
        console.error('Failed to fetch prices:', error);
      } finally {
        setIsLoadingPrices(false);
      }
    };

    fetchPrices();
  }, []);

  const totalBarrels = useMemo(() => {
    const { attendees, drinks } = formData;

    if (!attendees || attendees < MIN_ATTENDEES || drinks.length === 0) {
      return 0;
    }

    const avgLitersPerPerson =
      drinks.reduce((sum, d) => sum + LITERS_PER_PERSON[d], 0) / drinks.length;
    const totalLiters = attendees * avgLitersPerPerson;

    const calculatedBarrels = Math.ceil(totalLiters / BARREL_CAPACITY);

    const minRequiredBarrels = drinks.length;
    if (calculatedBarrels > 0 && calculatedBarrels < minRequiredBarrels) {
      return minRequiredBarrels;
    }

    return calculatedBarrels;
  }, [formData]);

  const distributeBarrelsEqually = useCallback((drinks: Drink[], total: number) => {
    const newDistribution: Record<Drink, number> = {
      [Drink.BEER]: 0,
      [Drink.FERNET]: 0,
      [Drink.GIN]: 0,
    };
    if (drinks.length > 0) {
      const barrelsPerDrink = Math.floor(total / drinks.length);
      const remainder = total % drinks.length;
      drinks.forEach((drink, index) => {
        newDistribution[drink] = barrelsPerDrink + (index < remainder ? 1 : 0);
      });
    }
    setBarrelDistribution(newDistribution);
  }, []);

  useEffect(() => {
    distributeBarrelsEqually(formData.drinks, totalBarrels);
  }, [formData.drinks, totalBarrels, distributeBarrelsEqually]);

  const showOneTapPerDrinkOption = useMemo(() => {
    return formData.drinks.some((drink) => (barrelDistribution[drink] || 0) > 1);
  }, [formData.drinks, barrelDistribution]);

  useEffect(() => {
    if (!showOneTapPerDrinkOption && calculationMode === 'oneTapPerDrink') {
      setCalculationMode('kit');
    }
  }, [showOneTapPerDrinkOption, calculationMode]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numValue = parseInt(e.target.value, 10);
    setFormData((prev) => ({ ...prev, attendees: numValue }));
    setAttendeesInput(numValue.toString());
    setAttendeesError(null);
  };

  const handleAttendeesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setAttendeesInput(value);

    if (value === '') {
      setAttendeesError(null);
      setFormData((prev) => ({ ...prev, attendees: 0 }));
      return;
    }

    const numValue = parseInt(value, 10);

    if (!isNaN(numValue)) {
      if (numValue > 0 && numValue < MIN_ATTENDEES) {
        setAttendeesError(`El mínimo es de ${MIN_ATTENDEES} asistentes.`);
      } else {
        setAttendeesError(null);
      }
      setFormData((prev) => ({ ...prev, attendees: numValue }));
    } else {
      setFormData((prev) => ({ ...prev, attendees: 0 }));
    }
  };

  const handleAttendeesBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const numValue = parseInt(e.target.value, 10);
    if (isNaN(numValue) || numValue < MIN_ATTENDEES) {
      setAttendeesInput(MIN_ATTENDEES.toString());
      setFormData((prev) => ({ ...prev, attendees: MIN_ATTENDEES }));
      setAttendeesError(null);
    }
  };

  const calculationResult: CalculationResult | null = useMemo(() => {
    if (totalBarrels <= 0 || !prices) return null;

    const breakdown: DrinkCalculation[] = [];
    let totalPrice = 0;
    let totalCanillas = 0;

    const drinksWithBarrels = formData.drinks.filter((d) => (barrelDistribution[d] || 0) > 0);
    const isDiscountApplied =
      calculationMode === 'kit' ||
      (calculationMode === 'oneTapPerDrink' && drinksWithBarrels.length > 0);

    switch (calculationMode) {
      case 'kit':
        totalCanillas = totalBarrels;
        drinksWithBarrels.forEach((drink) => {
          const barrels = barrelDistribution[drink] || 0;
          const pricePerKit = prices[drink]?.kitPrice || 0;
          const subtotal = barrels * pricePerKit;
          breakdown.push({
            drink,
            barrels,
            liters: barrels * BARREL_CAPACITY,
            subtotal,
            description: 'Kit completo(s)',
          });
          totalPrice += subtotal;
        });
        break;

      case 'barrelOnly':
        totalCanillas = 0;
        drinksWithBarrels.forEach((drink) => {
          const barrels = barrelDistribution[drink] || 0;
          const pricePerBarrel = prices[drink]?.barrelPrice || 0;
          const subtotal = barrels * pricePerBarrel;
          breakdown.push({
            drink,
            barrels,
            liters: barrels * BARREL_CAPACITY,
            subtotal,
            description: 'Barril(es) solo(s)',
          });
          totalPrice += subtotal;
        });
        break;

      case 'oneTapPerDrink':
      default:
        totalCanillas = drinksWithBarrels.length;
        drinksWithBarrels.forEach((drink) => {
          const barrels = barrelDistribution[drink] || 0;
          if (barrels === 0) return;

          const pricePerKit = prices[drink]?.kitPrice || 0;
          const pricePerBarrel = prices[drink]?.barrelPrice || 0;

          const subtotal = 1 * pricePerKit + Math.max(0, barrels - 1) * pricePerBarrel;

          const description =
            barrels === 1 ? '1 Kit completo' : `1 Kit + ${barrels - 1} barril(es)`;

          breakdown.push({
            drink,
            barrels,
            liters: barrels * BARREL_CAPACITY,
            subtotal,
            description,
          });
          totalPrice += subtotal;
        });
        break;
    }

    const totalLiters = breakdown.reduce((sum, item) => sum + item.liters, 0);

    return {
      breakdown,
      totalLiters,
      totalBarrels,
      totalCanillas,
      totalPrice,
      isDiscountApplied,
    };
  }, [formData.drinks, barrelDistribution, totalBarrels, prices, calculationMode]);

  const needsBiggerChopera = useMemo(() => {
    return Object.values(barrelDistribution).some((barrels: number) => barrels > 3);
  }, [barrelDistribution]);

  const orderText = useMemo(() => {
    if (!calculationResult) return null;

    const { breakdown, totalPrice } = calculationResult;
    const productsWithBarrels = breakdown.filter((item) => item.barrels > 0);

    const productsText = productsWithBarrels.map((item) => item.drink).join(', ');
    const quantityTextParts = productsWithBarrels.map(
      (item) => `${item.barrels}x ${item.drink} (${item.description})`
    );

    const quantityText = quantityTextParts.join(' + ');
    const priceText = totalPrice.toLocaleString('es-AR', { minimumFractionDigits: 0 });

    return [
      'Hola, quiero encargar:',
      `Producto(s): ${productsText}`,
      `Detalle: ${quantityText}`,
      `Total estimado: $${priceText}`,
      '',
      '¡Gracias!',
    ].join('\n');
  }, [calculationResult]);

  const whatsappLink = useMemo(() => {
    const baseUrl = 'https://wa.me/5493425521278';
    if (!orderText) {
      return baseUrl;
    }
    return `${baseUrl}?text=${encodeURIComponent(orderText)}`;
  }, [orderText]);

  const handleCopyClick = () => {
    if (!orderText || isCopied) return;

    navigator.clipboard
      .writeText(orderText)
      .then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2500);
      })
      .catch((err) => {
        console.error('Failed to copy text: ', err);
      });
  };

  const peopleRange = useMemo(() => {
    if (!calculationResult) return null;
    const drinksWithBarrels = calculationResult.breakdown.filter((item) => item.barrels > 0);
    if (drinksWithBarrels.length === 0) return null;

    let min = 0;
    let max = 0;
    drinksWithBarrels.forEach((item) => {
      const range = PEOPLE_PER_BARREL[item.drink];
      min += item.barrels * range.min;
      max += item.barrels * range.max;
    });
    return { min, max };
  }, [calculationResult]);

  const availableModes: CalculationMode[] = showOneTapPerDrinkOption
    ? ['barrelOnly', 'kit', 'oneTapPerDrink']
    : ['barrelOnly', 'kit'];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_450px] w-full min-w-0 lg:h-full">
      {/* Left Config Panel */}
      <section className="min-w-0 px-4 py-4 sm:p-8 lg:p-[4vw] border-b-2 lg:border-b-0 lg:border-r-2 border-[var(--ink)] lg:overflow-y-auto">
        <span className="font-mono-space text-[10px] sm:text-[11px] uppercase tracking-[0.15em] opacity-60 block mb-1.5 sm:mb-3">
          ¡Te ayudamos con tu evento!
        </span>
        <h1 className="font-syne font-extrabold w-full max-w-full text-[clamp(1.25rem,5.6vw,2.5rem)] lg:text-[clamp(2.25rem,3.6vw,3.9375rem)] leading-[0.95] tracking-[-0.04em] uppercase mb-2 sm:mb-4">
          Calculadora
          <br />
          de barriles
        </h1>
        <p className="opacity-60 max-w-none mb-3 sm:mb-6 lg:mb-10 text-xs sm:text-sm lg:text-base">
          Definí la cantidad de personas y te armamos un estimado aproximado
        </p>

        <form onSubmit={(e) => e.preventDefault()}>
          {/* 01. Cantidad de personas */}
          <div className="pt-3 sm:pt-6 lg:pt-8 border-t border-[var(--ink-faint)]">
            <div className="flex items-center justify-between gap-4 lg:block">
              <label
                htmlFor="attendees-input"
                className="font-mono-space text-[11px] uppercase tracking-[0.15em] opacity-60 block lg:mb-3"
              >
                01. Cantidad de personas
              </label>
              <input
                type="number"
                id="attendees-input"
                value={attendeesInput}
                onChange={handleAttendeesChange}
                onBlur={handleAttendeesBlur}
                onFocus={(e) => e.target.select()}
                className={`font-syne font-extrabold text-3xl sm:text-5xl lg:text-6xl leading-normal bg-transparent border-b-2 border-[var(--ink)]/20 focus:border-[var(--ink)] lg:border-none w-24 text-right lg:w-full lg:text-left outline-none py-0.5 px-1 lg:px-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none ${
                  attendeesError ? 'text-red-600' : 'text-[var(--ink)]'
                }`}
                aria-invalid={!!attendeesError}
                aria-describedby="attendees-error"
                min={MIN_ATTENDEES}
              />
            </div>
            <input
              type="range"
              min={MIN_ATTENDEES}
              max={MAX_ATTENDEES_FOR_CALC}
              step="5"
              value={Math.min(
                MAX_ATTENDEES_FOR_CALC,
                Math.max(MIN_ATTENDEES, formData.attendees || MIN_ATTENDEES)
              )}
              onChange={handleSliderChange}
              aria-label="Cantidad de personas"
              className="appearance-none w-full h-2 mt-3 sm:mt-4 bg-[var(--ink)]/15 cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-[var(--accent)] [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[var(--ink)] [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:bg-[var(--accent)] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[var(--ink)] [&::-moz-range-thumb]:rounded-none"
            />
            <div className="flex justify-between font-mono-space text-[10px] sm:text-[11px] opacity-50 mt-1 sm:mt-2">
              <span>{MIN_ATTENDEES}</span>
              <span>{MAX_ATTENDEES_FOR_CALC}</span>
            </div>
            {attendeesError && (
              <p
                id="attendees-error"
                className="font-mono-space text-xs text-red-600 mt-1.5"
                role="alert"
              >
                {attendeesError}
              </p>
            )}
          </div>
        </form>
      </section>

      {/* Right Results Panel */}
      <section className="min-w-0 bg-[var(--ink)] text-[var(--bg)] px-4 py-4 sm:p-6 lg:p-8 flex flex-col justify-between gap-4 lg:gap-6 lg:overflow-y-auto">
        {isEventTooLarge ? (
          <div className="my-auto space-y-5">
            <span className="font-mono-space text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] block">
              [ ESTIMACIÓN FINAL ]
            </span>
            <div className="border border-[var(--accent)] bg-[var(--accent)]/10 p-5 sm:p-6 space-y-3">
              <p className="font-syne font-extrabold text-xl sm:text-2xl uppercase text-[var(--accent)]">
                🚨 Tu evento es grande 🚀
              </p>
              <p className="text-sm text-[#F0F4F8]/80 leading-relaxed">
                Te recomendamos consultar con Pump Barrilito para asesorarte sobre promociones y barriles de mayor capacidad.
              </p>
            </div>
            <a
              href="https://wa.me/5493425521278?text=Hola%20👋%2C%20quiero%20consultar%20por%20un%20evento%20grande."
              target="_blank"
              rel="noopener noreferrer"
              className="block w-full py-3.5 px-4 text-center font-mono-space font-bold text-xs uppercase tracking-[0.1em] bg-[var(--accent)] text-[var(--ink)] hover:opacity-90 transition-opacity"
            >
              Consultar por WhatsApp
            </a>
          </div>
        ) : (
          <>
            <div>
              <span className="font-mono-space text-[10px] sm:text-[11px] uppercase tracking-[0.15em] text-[var(--accent)] block mb-2 lg:mb-4">
                [ ESTIMACIÓN FINAL ]
              </span>

              {calculationResult ? (
                <>
                  <div className="border border-[#F0F4F8]/20 p-3.5 sm:p-5 lg:p-6 mb-2.5 lg:mb-4 flex items-baseline justify-between gap-3 lg:block">
                    <p className="font-syne font-extrabold text-5xl sm:text-6xl lg:text-7xl leading-none text-[var(--accent)]">
                      {calculationResult.totalBarrels}
                    </p>
                    <p className="font-mono-space text-[10px] sm:text-[11px] uppercase tracking-[0.15em] opacity-60 lg:mt-2">
                      {calculationResult.totalBarrels === 1 ? 'Barril' : 'Barriles'} de 10 L
                    </p>
                  </div>

                  {peopleRange && (
                    <p className="text-xs sm:text-sm text-[#F0F4F8]/70 mb-3 lg:mb-6 leading-snug sm:leading-relaxed">
                      Con {calculationResult.totalBarrels}{' '}
                      {calculationResult.totalBarrels === 1 ? 'barril' : 'barriles'}, disfrutan entre{' '}
                      <strong className="text-[#F0F4F8]">{peopleRange.min}</strong> y{' '}
                      <strong className="text-[#F0F4F8]">{peopleRange.max}</strong> personas, según el consumo del grupo.
                    </p>
                  )}

                  <span className="font-mono-space text-[10px] sm:text-[11px] uppercase tracking-[0.15em] opacity-60 block mb-2 lg:mb-3">
                    Selecciona tu kit:
                  </span>
                  <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-3 lg:mb-6">
                    {availableModes.map((mode, idx) => {
                      const config = calculationModeConfig[mode];
                      const isSelected = calculationMode === mode;
                      const spanFull = availableModes.length === 3 && idx === 2;

                      return (
                        <div
                          key={mode}
                          className={`relative group ${spanFull ? 'col-span-2' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => setCalculationMode(mode)}
                            className={`w-full h-full text-left border p-2.5 sm:p-3.5 transition-colors cursor-pointer ${
                              isSelected
                                ? 'border-[var(--accent)] bg-[var(--accent)]/10'
                                : 'border-[#F0F4F8]/20 hover:border-[#F0F4F8]/50'
                            }`}
                          >
                            <strong className="block text-xs font-semibold text-[#F0F4F8]">
                              {config.title}
                            </strong>
                            <p className="text-[11px] text-[#F0F4F8]/60 mt-0.5 sm:mt-1">{config.text}</p>
                          </button>
                          <div className="hidden sm:block absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-[11px] text-center text-[var(--ink)] bg-[var(--bg)] border border-[var(--ink)] shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none z-10">
                            {config.tooltip}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="border-t border-[#F0F4F8]/10 pt-3 lg:pt-4 space-y-1.5 lg:space-y-2">
                    <div className="space-y-1 pb-1">
                      {calculationResult.breakdown
                        .filter(({ barrels }) => barrels > 0)
                        .map(({ drink, barrels, subtotal, description }) => (
                          <div
                            key={drink}
                            className="flex justify-between items-center text-[11px] sm:text-xs text-[#F0F4F8]/75 gap-2"
                          >
                            <span className="truncate">
                              {DRINK_ICONS[drink]} {drink} ({barrels}x) · {description}
                            </span>
                            <span className="font-mono-space shrink-0">
                              {subtotal.toLocaleString('es-AR', {
                                style: 'currency',
                                currency: 'ARS',
                                minimumFractionDigits: 0,
                              })}
                            </span>
                          </div>
                        ))}
                    </div>

                    <div className="flex justify-between items-baseline gap-2">
                      <span className="font-mono-space text-[10px] sm:text-[11px] uppercase tracking-[0.15em] opacity-60">
                        Total Estimado
                      </span>
                      <span className="font-syne font-extrabold text-3xl lg:text-4xl text-[var(--accent)]">
                        {calculationResult.totalPrice.toLocaleString('es-AR', {
                          style: 'currency',
                          currency: 'ARS',
                          minimumFractionDigits: 0,
                        })}
                      </span>
                    </div>

                    {calculationResult.isDiscountApplied && (
                      <p className="font-mono-space text-[10px] sm:text-[11px] text-[var(--accent)] tracking-wider">
                        ✓ DESCUENTO POR KIT APLICADO
                      </p>
                    )}
                  </div>

                  {needsBiggerChopera && (
                    <div className="mt-3 border border-yellow-400/50 bg-yellow-400/10 p-2.5 sm:p-3 text-xs text-yellow-200">
                      ⚠️ Para más de 30L te conviene una chopera más grande.{' '}
                      <a
                        href="https://wa.me/5493425521278?text=Hola%20👋%2C%20quiero%20consultar%20por%20mi%20pedido%20de%20barriles%20y%20chopera."
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold underline text-[var(--accent)] hover:opacity-80"
                      >
                        Consultanos 👉
                      </a>
                    </div>
                  )}
                </>
              ) : (
                <div className="border border-[#F0F4F8]/20 p-6 sm:p-8 text-center font-mono-space text-xs opacity-70">
                  {isLoadingPrices
                    ? 'Cargando precios actualizados...'
                    : 'Completa los datos para ver la estimación.'}
                </div>
              )}
            </div>

            <div className="space-y-2 pt-1 lg:pt-4">
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-3 lg:py-4 px-4 text-center font-mono-space font-bold text-xs uppercase tracking-[0.1em] bg-[var(--accent)] text-[var(--ink)] hover:opacity-90 transition-opacity"
              >
                Pedir por WhatsApp
              </a>
              <a
                href="https://www.instagram.com/pumpbarrilito/"
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full py-3 lg:py-4 px-4 text-center font-mono-space font-bold text-xs uppercase tracking-[0.1em] bg-[#1877F2] text-white hover:opacity-90 transition-opacity"
              >
                Instagram
              </a>
              <button
                type="button"
                onClick={handleCopyClick}
                disabled={!orderText || isCopied}
                className="block w-full py-2.5 lg:py-3.5 px-4 text-center font-mono-space font-bold text-[11px] uppercase tracking-[0.1em] border border-[#F0F4F8]/30 text-[#F0F4F8] hover:border-[#F0F4F8]/70 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                {isCopied ? 'Pedido copiado ✓' : 'Copiar resumen del pedido'}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
};

export default Calculator;
