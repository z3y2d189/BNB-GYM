import { useState } from 'react';
import useSettings from '../hooks/useSettings';
import { resolveApiAssetUrl } from '../api/client';

export default function TrainerCard({ trainer }) {
  const { lang } = useSettings();
  const text = trainer[lang] || {};
  const name = text.name || trainer.name;
  const image = trainer.profile_photo_url || trainer.image;
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <article className="trainer-card">
      <div className="trainer-photo">
        {image && !imageFailed
          ? <img src={resolveApiAssetUrl(image)} alt={name} loading="lazy" onError={() => setImageFailed(true)} />
          : <span className="trainer-photo-fallback" aria-hidden="true">{name?.trim().charAt(0).toUpperCase() || 'ϟ'}</span>}
      </div>
      <div className="trainer-body">
        <h3>{name}</h3>
        <b>{text.specialty || (lang === 'ar' ? 'مدرب معتمد' : 'Approved trainer')}</b>
        <p>{text.bio || (lang === 'ar' ? 'متاح لطلبات التدريب في BNB GYM.' : 'Available for training requests at BNB GYM.')}</p>
      </div>
    </article>
  );
}
