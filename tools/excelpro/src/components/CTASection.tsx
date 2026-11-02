import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

interface CTAButton {
  text: string;
  href: string;
}

interface CTASectionProps {
  title: string;
  description: string;
  primaryBtn: CTAButton;
  secondaryBtn?: CTAButton;
  background?: string;
}

export function CTASection({
  title,
  description,
  primaryBtn,
  secondaryBtn,
  background = 'bg-gradient-to-r from-primary/10 via-dark-800 to-primary/10',
}: CTASectionProps) {
  return (
    <section className="py-20">
      <div className={`container mx-auto px-4 ${background} rounded-3xl`}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center py-16"
        >
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-6">
            {title}
          </h2>
          
          <p className="text-lg text-text-secondary max-w-2xl mx-auto mb-10">
            {description}
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              to={primaryBtn.href}
              className="btn btn-primary px-8 py-4 text-lg"
            >
              {primaryBtn.text}
            </Link>
            
            {secondaryBtn && (
              <Link
                to={secondaryBtn.href}
                className="btn btn-ghost px-8 py-4 text-lg"
              >
                {secondaryBtn.text} <ArrowRight className="w-5 h-5 ml-2" />
              </Link>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
