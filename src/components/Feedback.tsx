"use client";

import { useState } from 'react';
import { Star, MessageSquare, X } from 'lucide-react';
import { usePathname } from 'next/navigation';

export default function Feedback() {
  const [isOpen, setIsOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comments, setComments] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  const pathname = usePathname();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return;
    
    setIsSubmitting(true);
    setSubmitError(null);
    
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rating,
          comments,
          path: pathname,
        }),
      });
      
      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      setSubmitted(true);
      setTimeout(() => {
        setIsOpen(false);
        // reset for future
        setTimeout(() => {
          setSubmitted(false);
          setRating(0);
          setComments('');
          setSubmitError(null);
        }, 300);
      }, 2000);
    } catch (error) {
      console.error('Failed to submit feedback', error);
      setSubmitError('Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 bg-indigo-600 text-white p-4 rounded-full shadow-lg hover:bg-indigo-700 hover:shadow-xl transition-all z-50 flex items-center gap-2 group"
      >
        <MessageSquare className="h-6 w-6" />
        <span className="max-w-0 overflow-hidden whitespace-nowrap group-hover:max-w-xs transition-all duration-300 ease-in-out font-medium">
          Feedback
        </span>
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden flex flex-col animate-in slide-in-from-bottom-5">
      <div className="bg-indigo-600 text-white p-4 flex justify-between items-center">
        <h3 className="font-bold flex items-center gap-2">
          <MessageSquare className="h-4 w-4" /> 
          Your Feedback
        </h3>
        <button 
          onClick={() => setIsOpen(false)}
          className="text-indigo-200 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      
      <div className="p-5">
        {submitted ? (
          <div className="text-center py-6">
            <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
              <Star className="h-6 w-6 fill-current" />
            </div>
            <p className="font-bold text-gray-900">Thank you!</p>
            <p className="text-sm text-gray-500 mt-1">Your feedback helps us improve.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2 text-center">
                How was your experience?
              </label>
              <div className="flex justify-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    className="p-1 focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star 
                      className={`h-8 w-8 ${
                        star <= (hoveredRating || rating) 
                          ? 'text-yellow-400 fill-current' 
                          : 'text-gray-300'
                      } transition-colors`} 
                    />
                  </button>
                ))}
              </div>
            </div>
            
            <div>
              <label htmlFor="comments" className="block text-sm font-semibold text-gray-700 mb-1">
                Tell us more (optional)
              </label>
              <textarea
                id="comments"
                rows={3}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="What did you like or dislike?"
                className="w-full text-black px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
              />
            </div>
            
            {submitError && (
              <p className="text-sm text-red-600 text-center">{submitError}</p>
            )}
            <button
              type="submit"
              disabled={rating === 0 || isSubmitting}
              className="w-full bg-indigo-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-1"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
