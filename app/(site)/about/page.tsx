import type { Metadata } from 'next';
import { Todo } from '@/components/bits';
import { Photo, type Art } from '@/components/photo';
import { getSite, photoUrl } from '@/lib/site';

export const metadata: Metadata = { title: 'About' };
const arts: Art[] = ['cafe', 'cup', 'dessert', 'tea', 'snack', 'cold'];
export default async function About() {
  const { story, photos } = await getSite();
  const gallery = photos.gallery ?? [];
  return (
    <div className="wrap py-12 sm:py-16">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <h1 className="text-5xl sm:text-6xl">About Leo Cafe</h1>
        <div className="max-w-prose whitespace-pre-line text-lg">{story || <Todo>Placeholder: your story goes here. Add it in Admin, under Settings.</Todo>}</div>
      </div>
      <h2 className="mb-6 mt-16 text-3xl sm:text-4xl">Gallery</h2>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
        {(gallery.length ? gallery : arts).map((g, i) => (
          <Photo key={i} src={gallery.length ? photoUrl(g) : null} alt={`Leo Cafe, picture ${i + 1}`} art={arts[i % 6]} sizes="(min-width: 1024px) 33vw, 50vw" className="aspect-[4/5] rounded-card sm:aspect-[4/3]" />))}
      </div>
    </div>
  );
}
