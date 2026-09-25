import { PageRoute } from '@dimensiondev/enums';
import { msg } from '@lingui/core/macro';
import { Trans } from '@lingui/react/macro';

import { LegalDocument } from '#/components/LegalDocument.js';
import { createPageTitleSSR } from '#/helpers/createPageTitle.js';
import { createSiteMetadata } from '#/helpers/createSiteMetadata.js';

export async function generateMetadata() {
    return createSiteMetadata(PageRoute.PrivacyPolicy, {
        title: await createPageTitleSSR(msg`Privacy Policy`),
    });
}

export default function PrivacyPolicyPage() {
    return (
        <LegalDocument title={<Trans>Privacy Policy</Trans>}>
            <h2>1. Introduction</h2>
            <p>Firefly (“us”, “we”, or “our”) operates the Firefly mobile application (the “App”).</p>
            <p>
                This page informs you of our policies regarding the collection, use, and disclosure of personal data
                when you use our App and the choices you have associated with that data.
            </p>
            <p>
                We use your data to provide and improve the App. By using the App, you agree to the collection and use
                of information in accordance with this policy.
            </p>

            <h2>2. Information Collection and Use</h2>
            <p>
                We collect several different types of information for various purposes to provide and improve our App.
            </p>
            <h3>Types of Data Collected</h3>
            <h3>Personal Data</h3>
            <p>
                While using our App, we may ask you to provide us with certain personally identifiable information that
                can be used to contact or identify you (“Personal Data”). Personally identifiable information may
                include, but is not limited to:
            </p>
            <ul>
                <li>Email address</li>
                <li>Cookies and Usage Data</li>
            </ul>
            <h3>Usage Data</h3>
            <p>
                When you access the App, we may also collect information that your browser sends whenever you visit our
                App (“Usage Data”).
            </p>
            <p>
                This Usage Data may include information such as your computer’s Internet Protocol address (e.g. IP
                address), browser type, browser version, the pages of our App that you visit, the time and date of your
                visit, the time spent on those pages, unique device identifiers and other diagnostic data.
            </p>
            <h3>Tracking &amp; Cookies Data</h3>
            <p>
                We use cookies and similar tracking technologies to track the activity on our App and hold certain
                information.
            </p>
            <p>
                Cookies are files with small amount of data which may include an anonymous unique identifier. Cookies
                are sent to your browser from a website and stored on your device. Tracking technologies also used are
                beacons, tags, and scripts to collect and track information and to improve and analyze our App.
            </p>
            <p>
                You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent. However,
                if you do not accept cookies, you may not be able to use some portions of our App.
            </p>
            <p>Examples of Cookies we use:</p>
            <ul>
                <li>Session Cookies. We use Session Cookies to operate our App.</li>
                <li>
                    Preference Cookies. We use Preference Cookies to remember your preferences and various settings.
                </li>
                <li>Security Cookies. We use Security Cookies for security purposes.</li>
            </ul>

            <h2>3. Use of Data</h2>
            <p>Firefly uses the collected data for various purposes:</p>
            <ul>
                <li>To provide and maintain the App</li>
                <li>To notify you about changes to our App</li>
                <li>To allow you to participate in interactive features of our App when you choose to do so</li>
                <li>To provide customer care and support</li>
                <li>To provide analysis or valuable information so that we can improve the App</li>
                <li>To monitor the usage of the App</li>
                <li>To detect, prevent and address technical issues</li>
            </ul>

            <h2>4. Transfer Of Data</h2>
            <p>
                Your information, including Personal Data, may be transferred to — and maintained on — computers located
                outside of your state, province, country or other governmental jurisdiction where the data protection
                laws may differ than those from your jurisdiction.
            </p>
            <p>
                If you are located outside United States and choose to provide information to us, please note that we
                transfer the data, including Personal Data, to the United States and process it there.
            </p>
            <p>
                Your consent to this Privacy Policy followed by your submission of such information represents your
                agreement to that transfer.
            </p>
            <p>
                Firefly will take all steps reasonably necessary to ensure that your data is treated securely and in
                accordance with this Privacy Policy and no transfer of your Personal Data will take place to an
                organization or a country unless there are adequate controls in place including the security of your
                data and other personal information.
            </p>

            <h2>5. Disclosure Of Data</h2>
            <h3>Legal Requirements</h3>
            <p>Firefly may disclose your Personal Data in the good faith belief that such action is necessary to:</p>
            <ul>
                <li>To comply with a legal obligation</li>
                <li>To protect and defend the rights or property of Firefly</li>
                <li>To prevent or investigate possible wrongdoing in connection with the App</li>
                <li>To protect the personal safety of users of the App or the public</li>
                <li>To protect against legal liability</li>
            </ul>

            <h2>6. Security of Data</h2>
            <p>
                The security of your data is important to us, but remember that no method of transmission over the
                Internet, or method of electronic storage is 100% secure. While we strive to use commercially acceptable
                means to protect your Personal Data, we cannot guarantee its absolute security.
            </p>

            <h2>7. Your Data Protection Rights Under General Data Protection Regulation (GDPR)</h2>
            <p>
                If you are a resident of the European Economic Area (EEA), you have certain data protection rights.
                Firefly aims to take reasonable steps to allow you to correct, amend, delete, or limit the use of your
                Personal Data.
            </p>
            <p>
                If you wish to be informed what Personal Data we hold about you and if you want it to be removed from
                our systems, please contact us.
            </p>
            <p>In certain circumstances, you have the following data protection rights:</p>
            <ul>
                <li>The right to access, update or to delete the information we have on you.</li>
                <li>The right of rectification.</li>
                <li>The right to object.</li>
                <li>The right of restriction.</li>
                <li>The right to data portability</li>
                <li>The right to withdraw consent</li>
            </ul>
            <p>Please note that we may ask you to verify your identity before responding to such requests.</p>
            <p>
                You have the right to complain to a Data Protection Authority about our collection and use of your
                Personal Data. For more information, please contact your local data protection authority in the European
                Economic Area (EEA).
            </p>

            <h2>8. Service Providers</h2>
            <p>
                We may employ third party companies and individuals to facilitate our App (“Service Providers”), to
                provide the App on our behalf, to perform App-related services or to assist us in analyzing how our App
                is used.
            </p>
            <p>
                These third parties have access to your Personal Data only to perform these tasks on our behalf and are
                obligated not to disclose or use it for any other purpose.
            </p>

            <h2>9. Links to Other Sites</h2>
            <p>
                Our App may contain links to other sites that are not operated by us. If you click on a third party
                link, you will be directed to that third party’s site. We strongly advise you to review the Privacy
                Policy of every site you visit.
            </p>
            <p>
                We have no control over and assume no responsibility for the content, privacy policies or practices of
                any third party sites or services.
            </p>

            <h2>10. Children’s Privacy</h2>
            <p>Our App does not address anyone under the age of 18 (“Children”).</p>
            <p>
                We do not knowingly collect personally identifiable information from anyone under the age of 18. If you
                are a parent or guardian and you are aware that your Children has provided us with Personal Data, please
                contact us. If we become aware that we have collected Personal Data from children without verification
                of parental consent, we take steps to remove that information from our servers.
            </p>

            <h2>11. Changes to This Privacy Policy</h2>
            <p>
                We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new
                Privacy Policy on this page.
            </p>
            <p>
                We will let you know via email and/or a prominent notice on our App, prior to the change becoming
                effective and update the “effective date” at the top of this Privacy Policy.
            </p>
            <p>
                You are advised to review this Privacy Policy periodically for any changes. Changes to this Privacy
                Policy are effective when they are posted on this page.
            </p>

            <h2>12. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us:</p>
            <ul>
                <li>
                    By email: <a href="mailto:info@mask.io">info@mask.io</a>
                </li>
            </ul>
        </LegalDocument>
    );
}
