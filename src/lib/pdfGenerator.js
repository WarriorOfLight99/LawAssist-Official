import { jsPDF } from "jspdf";
import html2canvas from "html2canvas";

/**
 * Generate PDF from text content with Unicode support for Indian languages
 * Uses html2canvas to render text as image to preserve Unicode characters
 */
export const generatePDF = async (content) => {
    // Create a temporary div to render the content
    const tempDiv = document.createElement('div');
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.top = '0';
    tempDiv.style.width = '700px'; // Closer to A4 width
    tempDiv.style.padding = '30px 40px'; // Reduced margins
    tempDiv.style.fontFamily = '"Times New Roman", serif'; // Formal font
    tempDiv.style.fontSize = '11pt'; // Slightly smaller font
    tempDiv.style.lineHeight = '1.4';
    tempDiv.style.color = '#000';
    tempDiv.style.backgroundColor = '#fff';
    tempDiv.style.whiteSpace = 'pre-wrap'; // Preserves newlines
    tempDiv.style.wordWrap = 'break-word'; // Prevents overflow

    // Handle RTI Object or Plain Text
    if (typeof content === 'object' && content.department) {
        // Format RTI Application
        tempDiv.innerHTML = `
            <div style="text-align: center; font-weight: bold; text-decoration: underline; margin-bottom: 15px; font-size: 13pt;">
                Application under Right to Information Act, 2005
            </div>
            <div style="margin-bottom: 15px;">
                <strong>To,</strong><br>
                The Public Information Officer (PIO),<br>
                ${content.department}<br>
                [Address of Department]
            </div>
            <div style="margin-bottom: 15px;">
                <strong>Subject:</strong> ${content.subject}
            </div>
            <div style="margin-bottom: 15px;">
                <strong>Respected Sir/Madam,</strong>
            </div>
            <div style="margin-bottom: 15px; text-align: justify;">
                ${content.body.replace(/\n/g, '<br>')}
            </div>
            <div style="margin-bottom: 20px;">
                <strong>Details of Fee:</strong><br>
                I am enclosing herewith an Indian Postal Order (IPO) / Court Fee Stamp of Rs. 10/- as the required application fee.
            </div>
            
            <div style="margin-top: 20px; page-break-inside: avoid;">
                <strong>Applicant Details:</strong>
                <table style="width: 100%; margin-top: 5px; border-collapse: collapse;">
                    <tr>
                        <td style="width: 80px; padding: 5px 0;">Name:</td>
                        <td style="border-bottom: 1px solid #000;"></td>
                    </tr>
                    <tr>
                        <td style="width: 80px; padding: 5px 0;">Address:</td>
                        <td style="border-bottom: 1px solid #000;"></td>
                    </tr>
                    <tr>
                        <td style="width: 80px; padding: 5px 0;"></td>
                        <td style="border-bottom: 1px solid #000;"></td>
                    </tr>
                    <tr>
                        <td style="width: 80px; padding: 5px 0;">Phone:</td>
                        <td style="border-bottom: 1px solid #000;"></td>
                    </tr>
                    <tr>
                        <td style="width: 80px; padding: 5px 0;">Date:</td>
                        <td style="border-bottom: 1px solid #000; width: 200px;"></td>
                    </tr>
                    <tr>
                        <td style="width: 80px; padding: 5px 0;">Sign:</td>
                        <td style="border-bottom: 1px solid #000; width: 200px;"></td>
                    </tr>
                </table>
            </div>
        `;
    } else {
        // Standard Letter
        tempDiv.textContent = content;
    }

    document.body.appendChild(tempDiv);

    try {
        // Render the div as canvas
        const canvas = await html2canvas(tempDiv, {
            scale: 2,
            useCORS: true,
            logging: false
        });

        // Create PDF
        const doc = new jsPDF('p', 'mm', 'a4');
        const imgData = canvas.toDataURL('image/png');

        const pdfWidth = doc.internal.pageSize.getWidth();
        const pdfHeight = doc.internal.pageSize.getHeight();
        const imgWidth = pdfWidth - 20; // 10mm margin on each side
        const imgHeight = (canvas.height * imgWidth) / canvas.width;

        let heightLeft = imgHeight;
        let position = 10;

        // Add first page
        doc.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= pdfHeight;

        // Add additional pages if needed
        while (heightLeft > 0) {
            position = heightLeft - imgHeight + 10;
            doc.addPage();
            doc.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
            heightLeft -= pdfHeight;
        }

        doc.save('LawAssist_Letter.pdf');
    } finally {
        // Clean up
        document.body.removeChild(tempDiv);
    }
};
