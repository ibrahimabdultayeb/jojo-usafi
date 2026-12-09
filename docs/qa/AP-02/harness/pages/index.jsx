import { ProductPhoto } from "../../../../../src/components/product/ProductPhoto";
import manifest from "../../fixtures/manifest.json";
export function getServerSideProps({query}) {
 const fixture=manifest.find(x=>x.name===query.file) ?? manifest[8];
 const size=["thumb","card","detail"].includes(query.size)?query.size:"detail";
 return {props:{fixture,size}};
}
export default function Page({fixture,size}) {
 const product={image:{src:"/api/image?file="+fixture.name,width:fixture.width,height:fixture.height,source:"SYNTHETIC AP-02"}};
 return <><style>{`
 body{margin:0;font-family:Arial,sans-serif;color:#102d48;background:#eef5fa}
 header{padding:16px} .frame{margin:16px;width:80px}
 .frame.card{width:calc(50vw - 24px)} .frame.detail{width:calc(100vw - 32px)}
 @media(min-width:1024px){.frame.card{width:230px}.frame.detail{width:560px}}
 @media(min-width:1280px){.frame.card{width:250px}}
 .relative{position:relative}.aspect-square{aspect-ratio:1}.w-full{width:100%}.h-full{height:100%}
 .overflow-hidden{overflow:hidden}.bg-white{background:white}.object-contain{object-fit:contain}
 img{box-sizing:border-box;display:block}.p-1\\.5{padding:6px}.p-3{padding:12px}.p-6{padding:24px}
 @media(min-width:640px){.sm\\:p-4{padding:16px}}@media(min-width:768px){.md\\:p-10{padding:40px}}
 `}</style><header>AP-02 isolated test asset — {size} — {fixture.name}</header>
 <div className={"frame "+size}><ProductPhoto product={product} alt="Synthetic label study, not a real product" size={size} priority /></div></>;
}
