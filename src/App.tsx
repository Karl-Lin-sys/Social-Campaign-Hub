import React, { useState } from 'react';
import { GeneratedPosts, GeneratedImages } from './types';
import { Loader2, RefreshCw, Copy, Check, Image as ImageIcon, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [idea, setIdea] = useState('');
  const [tone, setTone] = useState('professional');
  const [imageSize, setImageSize] = useState('1K');
  const [aspectRatio, setAspectRatio] = useState('Platform Optimal');
  
  const [posts, setPosts] = useState<GeneratedPosts | null>(null);
  const [images, setImages] = useState<GeneratedImages>({ linkedin: null, twitter: null, instagram: null });
  
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [loadingImages, setLoadingImages] = useState({ linkedin: false, twitter: false, instagram: false });
  const [error, setError] = useState<string | null>(null);

  const [copiedStates, setCopiedStates] = useState<{ [key: string]: boolean }>({});

  const handleCopy = (text: string, platform: string) => {
    navigator.clipboard.writeText(text);
    setCopiedStates({ ...copiedStates, [platform]: true });
    setTimeout(() => {
      setCopiedStates(prev => ({ ...prev, [platform]: false }));
    }, 2000);
  };

  const generateImage = async (platform: 'linkedin' | 'twitter' | 'instagram', prompt: string, requestedRatio: string) => {
    setLoadingImages(prev => ({ ...prev, [platform]: true }));
    try {
      let finalRatio = requestedRatio;
      if (finalRatio === 'Platform Optimal') {
        if (platform === 'linkedin') finalRatio = '16:9';
        else if (platform === 'twitter') finalRatio = '16:9';
        else if (platform === 'instagram') finalRatio = '1:1';
      }

      const res = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          aspectRatio: finalRatio,
          imageSize
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate image');
      
      setImages(prev => ({ ...prev, [platform]: data.image }));
    } catch (err: any) {
      console.error(`Error generating ${platform} image:`, err);
    } finally {
      setLoadingImages(prev => ({ ...prev, [platform]: false }));
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) return;

    setLoadingPosts(true);
    setError(null);
    setPosts(null);
    setImages({ linkedin: null, twitter: null, instagram: null });
    setLoadingImages({ linkedin: false, twitter: false, instagram: false });

    try {
      const res = await fetch('/api/generate-posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, tone })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate posts');
      
      setPosts(data);
      
      // Fire off image generations concurrently
      generateImage('linkedin', data.linkedin.imagePrompt, aspectRatio);
      generateImage('twitter', data.twitter.imagePrompt, aspectRatio);
      generateImage('instagram', data.instagram.imagePrompt, aspectRatio);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingPosts(false);
    }
  };

  const tones = ['professional', 'witty', 'urgent', 'inspirational', 'educational'];
  const sizes = ['1K', '2K', '4K'];
  const ratios = ['Platform Optimal', '1:1', '2:3', '3:2', '3:4', '4:3', '9:16', '16:9', '21:9'];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans p-6 md:p-12 lg:p-16">
      <div className="max-w-5xl mx-auto space-y-12">
        
        <header className="space-y-4 text-center">
          <div className="inline-flex items-center justify-center p-3 bg-blue-100 text-blue-600 rounded-2xl mb-2">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-neutral-900">
            Cross-Platform Campaign
          </h1>
          <p className="text-lg text-neutral-500 max-w-2xl mx-auto">
            Generate tailored social media posts and accompanying images for LinkedIn, Twitter, and Instagram from a single idea.
          </p>
        </header>

        <form onSubmit={handleGenerate} className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-neutral-200/60 space-y-8">
          <div className="space-y-3">
            <label htmlFor="idea" className="block text-sm font-semibold text-neutral-700">What's your idea?</label>
            <textarea
              id="idea"
              value={idea}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="e.g., We are launching a new eco-friendly water bottle that keeps drinks cold for 24 hours..."
              className="w-full min-h-[120px] p-4 rounded-2xl border border-neutral-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none text-base"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-neutral-700">Tone of Voice</label>
              <div className="flex flex-wrap gap-2">
                {tones.map(t => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setTone(t)}
                    className={`px-4 py-2 rounded-full text-sm font-medium capitalize transition-all ${
                      tone === t ? 'bg-neutral-900 text-white' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-neutral-700">Image Resolution</label>
              <select
                value={imageSize}
                onChange={(e) => setImageSize(e.target.value)}
                className="w-full p-3 rounded-xl border border-neutral-300 bg-neutral-50 outline-none focus:ring-2 focus:ring-blue-500"
              >
                {sizes.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-neutral-700">Aspect Ratio</label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="w-full p-3 rounded-xl border border-neutral-300 bg-neutral-50 outline-none focus:ring-2 focus:ring-blue-500"
              >
                {ratios.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loadingPosts || !idea.trim()}
            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-semibold text-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingPosts ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Crafting your campaign...</>
            ) : (
              <><Sparkles className="w-5 h-5" /> Generate Campaign</>
            )}
          </button>
        </form>

        {error && (
          <div className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-center gap-3 border border-red-100">
            <AlertCircle className="w-5 h-5" />
            <p className="font-medium">{error}</p>
          </div>
        )}

        <AnimatePresence>
          {posts && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              <PlatformCard
                platform="LinkedIn"
                post={posts.linkedin.content}
                image={images.linkedin}
                loadingImage={loadingImages.linkedin}
                copied={copiedStates['linkedin']}
                onCopy={() => handleCopy(posts.linkedin.content, 'linkedin')}
                onRegenerateImage={() => generateImage('linkedin', posts.linkedin.imagePrompt, aspectRatio)}
                theme="border-blue-200 bg-blue-50/30"
                iconColor="text-blue-600"
              />
              <PlatformCard
                platform="Twitter"
                post={posts.twitter.content}
                image={images.twitter}
                loadingImage={loadingImages.twitter}
                copied={copiedStates['twitter']}
                onCopy={() => handleCopy(posts.twitter.content, 'twitter')}
                onRegenerateImage={() => generateImage('twitter', posts.twitter.imagePrompt, aspectRatio)}
                theme="border-neutral-200 bg-neutral-50"
                iconColor="text-neutral-900"
              />
              <PlatformCard
                platform="Instagram"
                post={posts.instagram.content}
                image={images.instagram}
                loadingImage={loadingImages.instagram}
                copied={copiedStates['instagram']}
                onCopy={() => handleCopy(posts.instagram.content, 'instagram')}
                onRegenerateImage={() => generateImage('instagram', posts.instagram.imagePrompt, aspectRatio)}
                theme="border-pink-200 bg-pink-50/30"
                iconColor="text-pink-600"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PlatformCard({ platform, post, image, loadingImage, copied, onCopy, onRegenerateImage, theme, iconColor }: any) {
  return (
    <div className={`flex flex-col border ${theme} rounded-3xl overflow-hidden shadow-sm`}>
      <div className="p-5 border-b border-inherit bg-white/50 flex items-center justify-between">
        <h3 className={`font-bold text-lg flex items-center gap-2 ${iconColor}`}>
          {platform}
        </h3>
        <button
          onClick={onCopy}
          className="p-2 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-full transition-all"
          title="Copy text"
        >
          {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
      
      <div className="p-6 flex-grow bg-white whitespace-pre-wrap text-neutral-700 text-sm leading-relaxed border-b border-inherit">
        {post}
      </div>
      
      <div className="p-6 bg-white flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1">
            <ImageIcon className="w-3 h-3" /> Generated Asset
          </h4>
          <button 
            onClick={onRegenerateImage}
            disabled={loadingImage}
            className="text-xs font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50 flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${loadingImage ? 'animate-spin' : ''}`} /> 
            Regenerate
          </button>
        </div>
        
        <div className="relative w-full rounded-2xl overflow-hidden bg-neutral-100 border border-neutral-200 flex items-center justify-center min-h-[200px]">
          {loadingImage ? (
            <div className="flex flex-col items-center gap-3 text-neutral-400">
              <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              <span className="text-sm font-medium">Generating image...</span>
            </div>
          ) : image ? (
            <img src={image} alt={`${platform} asset`} className="w-full h-auto object-cover" />
          ) : (
            <div className="flex flex-col items-center gap-2 text-neutral-400">
              <ImageIcon className="w-8 h-8 opacity-50" />
              <span className="text-sm">Image failed</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

