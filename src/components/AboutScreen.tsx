import React, { useState } from 'react';
import {
  Info,
  ShieldCheck,
  Code2,
  Heart,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Globe,
  Terminal,
} from 'lucide-react';

export const AboutScreen: React.FC = () => {
  const [showLicenseText, setShowLicenseText] = useState(false);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6">
      {/* Title & Brand */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Info className="w-5 h-5 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h2 className="text-xl font-bold tracking-tight text-[#1C1B1F] dark:text-[#E6E1E5]">
            About ShNews
          </h2>
        </div>
        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Version 0.1 · Simple, Private, Open-Source Android RSS Reader
        </p>
      </div>

      {/* Paragraph 1: The App and GPL v3 per FR6 */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#2F6FDE] dark:text-[#7AA7F5]">
          <ShieldCheck className="w-4 h-4" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Open-Source & GNU GPL v3
          </h3>
        </div>

        <p className="text-xs text-[#1C1B1F]/90 dark:text-[#E6E1E5]/90 leading-relaxed">
          ShNews is a simple, private, open-source RSS reader for Android distributed under the{' '}
          <strong>GNU General Public License v3.0 (GPLv3)</strong>. Designed with pure focus on
          speed, reader privacy, and offline sovereignty, ShNews enables you to add any number of RSS
          or Atom feeds and read full articles inside the app without accounts, tracking analytics, or
          cloud dependencies. All articles and feed credentials reside entirely on your personal
          device.
        </p>
      </section>

      {/* Section 2: Why it matters per FR6 */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-4">
        <div className="flex items-center gap-2 text-[#2F6FDE] dark:text-[#7AA7F5]">
          <Globe className="w-4 h-4" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Why It Matters
          </h3>
        </div>

        <div className="space-y-3 text-xs text-[#1C1B1F]/90 dark:text-[#E6E1E5]/90 leading-relaxed">
          <p>
            How you receive your daily news defines your worldview. Over the past two decades,
            monopolistic social networks and proprietary aggregators converted the open web into
            algorithmic engagement traps. Their software is deliberately closed to conceal how
            algorithms prioritize controversy over truth and extract behavioral telemetry for
            targeted advertisers.
          </p>

          <p>
            An RSS reader, by contrast, must be uncompromisingly open source. When software is open
            and governed by copyleft licensing like GPL v3, you have mathematical and legal certainty
            that the tool works for you, not an advertising broker. There is no silent telemetry, no
            algorithmic shadow-banning, and no corporate paywall inserted between you and the
            writers you trust.
          </p>

          <p>
            Open standards like RSS and Atom are among the crowning achievements of the internet:
            resilient, decentralized, and ownerless protocols that treat all publications equally. By
            embracing open formats, we preserve the web as an open library rather than a walled
            garden.
          </p>

          {/* Call to Action per FR6 */}
          <div className="p-3.5 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15 border border-[#2F6FDE]/20 text-[#2F6FDE] dark:text-[#7AA7F5] font-medium space-y-1">
            <span className="font-bold block">Take Action:</span>
            <span>
              Support independent journalists and open web projects. Subscribe directly via RSS,
              share open-source tools with friends and colleagues, and defend decentralized protocols.
            </span>
          </div>
        </div>
      </section>

      {/* Section 3: Technical Specifications & GPL License Details */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
            <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
              License & Architectural Compliance
            </h3>
          </div>
          <button
            onClick={() => setShowLicenseText(!showLicenseText)}
            className="flex items-center gap-1 text-xs text-[#2F6FDE] dark:text-[#7AA7F5] hover:underline font-semibold"
          >
            <span>{showLicenseText ? 'Hide License' : 'View GPL v3'}</span>
            {showLicenseText ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-1.5">
          <li>• <strong>Architecture:</strong> Android Jetpack Compose · Room Database · StateFlow</li>
          <li>• <strong>Typography:</strong> Playpen Sans (Open Font License)</li>
          <li>• <strong>Color Tokens:</strong> Warm neutral (#FAF9F5 light / #262624 dark), Primary blue (#2F6FDE / #7AA7F5)</li>
          <li>• <strong>Permissions:</strong> INTERNET only (zero background location, zero contacts, zero telemetry)</li>
          <li>• <strong>Package:</strong> org.shnews.app</li>
        </ul>

        {showLicenseText && (
          <div className="mt-3 p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[#E8E6DF] dark:border-[#3D3D3A] text-[11px] font-mono leading-relaxed max-h-52 overflow-y-auto text-[#79747E] dark:text-[#938F99]">
            <p className="font-bold text-[#1C1B1F] dark:text-[#E6E1E5] mb-2">
              GNU GENERAL PUBLIC LICENSE, Version 3, 29 June 2007
            </p>
            <p className="mb-2">
              Copyright (C) 2007 Free Software Foundation, Inc. &lt;https://fsf.org/&gt;
            </p>
            <p className="mb-2">
              Everyone is permitted to copy and distribute verbatim copies of this license document,
              but changing it is not allowed.
            </p>
            <p className="mb-2">
              The GNU General Public License is a free, copyleft license for software and other
              kinds of works. The licenses for most software and other practical works are designed
              to take away your freedom to share and change the works. By contrast, the GNU General
              Public License is intended to guarantee your freedom to share and change all versions of
              a program--to make sure it remains free software for all its users.
            </p>
            <p>
              This program is distributed in the hope that it will be useful, but WITHOUT ANY
              WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
              PARTICULAR PURPOSE.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
