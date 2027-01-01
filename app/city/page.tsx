'use client';
import dynamic from 'next/dynamic';

const CityGame = dynamic(() => import('../../components/city/CityGame'), { ssr: false });

export default function Page() { return <CityGame />; }
