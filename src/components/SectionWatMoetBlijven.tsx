import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Heart, Send, CheckCircle2, MapPin, Trees } from 'lucide-react';
import { store } from '../services/store';
import { submitNetlifyForm } from '../services/netlifyForms';

export const SectionWatMoetBlijven: React.FC = () => {
  const [text, setText] = useState('');
  const [locationName, setLocationName] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    store.addResponse({
      participantId: store.getParticipant().id,
      type: 'wat_moet_blijven',
      customText: locationName ? `[Locatie: ${locationName}] ${text}` : text,
    });
    void submitNetlifyForm('wat-moet-blijven', {
      locatie: locationName || '',
      toelichting: text.trim(),
    });

    setSubmitted(true);
  };

  return (
    <section className="relative py-20 md:py-28 bg-[#1E2B22] text-[#F5F2EA] overflow-hidden">
      {/* Subtle landscape background glow */}
      <div
        className="absolute inset-0 opacity-15 bg-cover bg-center pointer-events-none"
        style={{
          backgroundImage: `url('https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2400&q=80')`,
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#1E2B22] via-[#1E2B22]/90 to-[#1E2B22]" />

      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-10 md:mb-12">
          <span className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-heading font-extrabold text-[#D8A866] uppercase tracking-[0.18em] mb-4">
            <Heart className="w-3.5 h-3.5 text-[#D8A866]" />
            <span>Wat maakt deze plek mooi?</span>
          </span>

          <h2
            className="font-heading font-extrabold tracking-[-0.025em] text-white leading-[1.1]"
            style={{ fontSize: 'clamp(1.75rem, 3.1vw, 2.55rem)' }}
          >
            Goed nadenken begint met
            <br />
            weten wat moet blijven.
          </h2>

          <p className="mt-4 text-sm sm:text-base text-[#DDD7C8] font-body leading-relaxed">
            Welke kwaliteiten rondom de Rietweg 3 en de rotonde aan de N309 mogen we niet kwijtraken? Denk aan groene zichtlijnen, veilige fietsroutes, rust richting de omliggende wijken of fijne wandelpaden.
          </p>
        </div>

        {!submitted ? (
          <form
            name="wat-moet-blijven"
            method="POST"
            data-netlify="true"
            data-netlify-honeypot="bot-field"
            onSubmit={handleSubmit}
            className="max-w-2xl mx-auto bg-[#233228]/95 border border-white/12 rounded-[6px] p-6 sm:p-10 shadow-2xl space-y-6"
          >
            <input type="hidden" name="form-name" value="wat-moet-blijven" />
            <div>
              <label htmlFor="plek-input" className="block text-[11px] font-heading font-extrabold text-[#D8A866] uppercase tracking-[0.14em] mb-2">
                Welke plek bedoel je? (hoeft niet)
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#C2BDB2] absolute left-3.5 top-3.5" />
                <input
                  id="plek-input"
                  name="locatie"
                  type="text"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="Bijv. de groene rand langs de Rietweg, de fietsoversteek bij de rotonde N309 of het uitzicht richting het buitengebied..."
                  className="w-full pl-10 pr-4 py-3 rounded-[4px] bg-[#18231B] border border-white/15 text-sm text-white focus:outline-hidden focus:border-[#D8A866]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="moet-blijven-textarea" className="block text-[11px] font-heading font-extrabold text-[#D8A866] uppercase tracking-[0.14em] mb-2">
                Wat mag hier nooit verdwijnen? *
              </label>
              <textarea
                id="moet-blijven-textarea"
                name="toelichting"
                required
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Schrijf gewoon in je eigen woorden wat je mooi of belangrijk vindt aan deze plek..."
                maxLength={800}
                className="w-full px-4 py-3.5 rounded-[4px] bg-[#18231B] border border-white/15 text-sm text-white focus:outline-hidden focus:border-[#D8A866] leading-relaxed"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
              <span className="text-xs text-[#C2BDB2] font-body">
                Anoniem · We nemen dit mee in het verslag
              </span>

              <button
                type="submit"
                disabled={!text.trim()}
                className="w-full sm:w-auto px-7 py-3.5 rounded-[3px] bg-[#B86B14] hover:bg-[#9D580E] text-white font-heading font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-40 cursor-pointer"
              >
                <span>Verstuur mijn tip</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="max-w-xl mx-auto bg-[#233228] border border-white/12 rounded-[6px] p-8 sm:p-10 text-center space-y-4 shadow-2xl"
          >
            <CheckCircle2 className="w-12 h-12 text-[#D8A866] mx-auto" />
            <h3 className="text-2xl font-heading font-black text-white">
              Bedankt voor je mooie tip!
            </h3>
            <p className="text-sm text-[#DDD7C8] font-body leading-relaxed">
              We hebben jouw reactie opgeslagen. Zo weten het ontwerpteam en de gemeente precies welke kwaliteiten rond de Rietweg 3 belangrijk zijn bij het uitwerken van de Buurthub.
            </p>
            <button
              onClick={() => {
                setSubmitted(false);
                setText('');
                setLocationName('');
              }}
              className="text-xs font-heading font-bold text-[#D8A866] hover:text-white underline underline-offset-4 pt-2 block mx-auto cursor-pointer"
            >
              Nog iets doorgeven
            </button>
          </motion.div>
        )}
      </div>
    </section>
  );
};
